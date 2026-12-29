import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AppSidebar, type NavSection } from '@/components/app-sidebar';
import { SubscriptionBanner } from '@/components/subscription-banner';
import { AdminClientsView } from '@/components/views/admin/admin-clients-view';
import { AdminInvoicesView } from '@/components/views/admin/admin-invoices-view';
import { AdminOverviewView } from '@/components/views/admin/admin-overview-view';
import { AdminUsersView } from '@/components/views/admin/admin-users-view';
import { LandingPage } from '@/components/landing-page';
import { LoginPage } from '@/components/login-page';
import { SiteHeader } from '@/components/site-header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { AccountView, type AccountTab } from '@/components/views/account-view';
import { AttendanceView } from '@/components/views/attendance-view';
import { BranchesView } from '@/components/views/branches-view';
import { EmployeeMonitorView } from '@/components/views/employee-monitor-view';
import { EmployeeWorkspace } from '@/components/views/employee-workspace';
import { EmployeesView } from '@/components/views/employees-view';
import { PersonalAttendanceView } from '@/components/views/personal-attendance-view';
import { PersonalOverviewView } from '@/components/views/personal-overview-view';
import { RoadmapView } from '@/components/views/roadmap-view';
import { RolesView } from '@/components/views/roles-view';
import {
  apiFetchMe,
  apiFetchTenantOverview,
  apiLogout,
  apiRefreshSession,
  clearSessionAndOfflineCache,
  loadCachedTenantOverview,
  loadSession,
  saveSession,
  UnauthorizedError,
  type SessionData,
  type TenantOverviewData
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import {
  ACCOUNT_TAB_PATHS,
  parseDashboardPath,
  sectionToPath,
  useAppRouter
} from '@/lib/router';

export default function App() {
  const { t } = useI18n();
  const { route, pathname, search, navigate } = useAppRouter();
  const isDemoMode = new URLSearchParams(search).get('demo') === '1';
  const [session, setSession] = useState<SessionData | null>(() => loadSession());
  const defaultSectionFor = useCallback(
    (s: SessionData | null): NavSection =>
      s?.user.isPlatformAdmin && !s.activeCompanyId
        ? 'admin-overview'
        : 'personal-overview',
    []
  );
  const parsedPath = parseDashboardPath(pathname);
  const activeSection: NavSection =
    parsedPath.section ?? defaultSectionFor(session);
  const activeAccountTab: AccountTab =
    parsedPath.accountTab ??
    (activeSection === 'billing' ? 'subscription' : 'account');

  const selectSection = useCallback(
    (section: NavSection, replace = false) => {
      navigate(sectionToPath(section), replace);
    },
    [navigate]
  );

  const selectAccountTab = useCallback(
    (tab: AccountTab) => {
      navigate(ACCOUNT_TAB_PATHS[tab]);
    },
    [navigate]
  );

  const [adminRefreshKey, setAdminRefreshKey] = useState(0);
  const [overview, setOverview] = useState<TenantOverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Dynamic browser tab title per route
  useEffect(() => {
    if (route === '/dashboard') {
      document.title = 'Qubera | Dashboard';
    } else if (route === '/login') {
      document.title = 'Qubera | Sign In';
    } else {
      document.title = 'Qubera | Next-Gen ERP';
    }
  }, [route]);

  // Route guards: /dashboard requires auth, /login redirects to default dashboard route,
  // and bare, unknown, or disallowed /dashboard/* paths normalize to the default section URL.
  useEffect(() => {
    const hasCo = Boolean(session?.activeCompanyId && session.companies.length > 0);
    const sec = parsedPath.section;
    const isAdminSec =
      sec === 'admin-overview' ||
      sec === 'admin-clients' ||
      sec === 'admin-invoices' ||
      sec === 'admin-users';

    if (route === '/dashboard' && !session) {
      navigate('/login', true);
    } else if (route === '/login' && session) {
      navigate(sectionToPath(defaultSectionFor(session)), true);
    } else if (route === '/dashboard' && session) {
      if (!sec || (isAdminSec && !session.user.isPlatformAdmin) || (!isAdminSec && !hasCo)) {
        navigate(sectionToPath(defaultSectionFor(session)), true);
      }
    }
  }, [route, session, parsedPath.section, defaultSectionFor, navigate]);

  const forceExpireLogout = useCallback(async () => {
    const refreshToken = session?.refreshToken;
    setSession(null);
    setOverview(null);
    navigate('/login', true);
    toast.info(t('common.sessionExpired'));
    await apiLogout(refreshToken);
  }, [session?.refreshToken, navigate, t]);

  const sessionRef = useRef<SessionData | null>(session);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  // Proactive /auth/me check: loads fresh profile, verifies expiration, and rotates token in 24h-60h window
  const verifySession = useCallback(async () => {
    const current = sessionRef.current;
    if (route !== '/dashboard' || !current?.token) return;

    // Fast client-side check if refresh token is already past expiry
    if (current.refreshExpiresAt && new Date(current.refreshExpiresAt).getTime() <= Date.now()) {
      await forceExpireLogout();
      return;
    }

    if (!navigator.onLine) return;

    try {
      const me = await apiFetchMe(current.token, current.activeCompanyId);
      const synced: SessionData = {
        ...current,
        expiresAt: me.session.expiresAt ?? current.expiresAt ?? null,
        user: {
          id: me.user.id,
          name: me.user.name,
          username: me.user.username,
          email: me.user.email,
          phone: me.user.phone,
          photoUrl: me.user.photoUrl,
          isPlatformAdmin: me.user.isPlatformAdmin
        },
        companies: me.companies.length > 0 ? me.companies : current.companies
      };
      saveSession(synced);
      sessionRef.current = synced;

      // Sliding refresh window: if session age is > 24h and < 60h, rotate token silently
      if (me.session.shouldRefresh) {
        const refreshed = await apiRefreshSession(synced);
        if (refreshed) {
          setSession(refreshed);
          return;
        }
        await forceExpireLogout();
        return;
      }

      // Only trigger React state update if profile fields changed (avoid re-fetch loop)
      if (
        synced.user.name !== current.user.name ||
        synced.user.email !== current.user.email ||
        synced.companies.length !== current.companies.length ||
        synced.expiresAt !== current.expiresAt
      ) {
        setSession(synced);
      }
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        const refreshed = await apiRefreshSession(current);
        if (refreshed) {
          setSession(refreshed);
          return;
        }
        await forceExpireLogout();
      }
    }
  }, [route, forceExpireLogout]);

  // Verify on /dashboard entry, on tab focus, and every 15 minutes
  useEffect(() => {
    if (route !== '/dashboard' || !session?.token) return;
    void verifySession();

    const interval = window.setInterval(() => {
      void verifySession();
    }, 15 * 60 * 1000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void verifySession();
      }
    };
    const onFocus = () => {
      void verifySession();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
    };
  }, [route, session?.token, verifySession]);

  const refreshOverview = useCallback(async () => {
    if (route !== '/dashboard' || !session?.token || !session.activeCompanyId) {
      return;
    }

    if (!navigator.onLine) {
      const cached = loadCachedTenantOverview(session.activeCompanyId);
      if (cached) {
        setOverview(cached);
        toast.info(t('common.offlineToast'));
      }
      return;
    }

    setLoadingOverview(true);
    try {
      const data = await apiFetchTenantOverview(session.token, session.activeCompanyId);
      setOverview(data);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        const refreshed = await apiRefreshSession(session);
        if (refreshed) {
          setSession(refreshed);
          return;
        }
        await clearSessionAndOfflineCache();
        setSession(null);
        setOverview(null);
        navigate('/login', true);
        toast.info(t('common.sessionExpired'));
        return;
      }
      const cached = loadCachedTenantOverview(session.activeCompanyId);
      if (cached) setOverview(cached);
      toast.error(err instanceof Error ? err.message : t('common.loadWorkspaceError'));
    } finally {
      setLoadingOverview(false);
    }
  }, [route, session, t, navigate]);

  useEffect(() => {
    void refreshOverview();
  }, [refreshOverview]);

  function handleAuthenticated(nextSession: SessionData) {
    setSession(nextSession);
    navigate(sectionToPath(defaultSectionFor(nextSession)), true);
  }

  async function handleLogout() {
    const refreshToken = session?.refreshToken;
    setSession(null);
    setOverview(null);
    navigate('/login', true);
    await apiLogout(refreshToken);
  }

  function handleSwitchCompany(companyId: string) {
    if (!session) return;
    const updated = { ...session, activeCompanyId: companyId };
    saveSession(updated);
    setSession(updated);
    toast.success(t('common.companySwitched'));
  }

  if (route === '/') {
    return <LandingPage isAuthenticated={Boolean(session)} onNavigate={navigate} />;
  }

  if (route === '/login' || !session) {
    return (
      <LoginPage
        demoMode={isDemoMode}
        onAuthenticated={handleAuthenticated}
        onBackHome={() => navigate('/')}
      />
    );
  }

  const MANAGEMENT_PERMS = [
    'branches:manage',
    'employees:read',
    'employees:manage',
    'roles:read',
    'roles:manage',
    'attendance:approve',
    'company:manage',
    'billing:manage'
  ];
  const permissions = overview?.permissions ?? [];
  const hasCompany = Boolean(session.activeCompanyId && session.companies.length > 0);
  const isAdminSection =
    activeSection === 'admin-overview' ||
    activeSection === 'admin-clients' ||
    activeSection === 'admin-invoices' ||
    activeSection === 'admin-users';
  const isSubscriptionExpired = Boolean(
    overview?.subscription?.isReadOnly || overview?.company.effectiveStatus === 'expired'
  );
  const canWrite = isOnline && !isSubscriptionExpired;

  const hasManagementAccess =
    session.user.isPlatformAdmin ||
    !overview ||
    permissions.some((p) => MANAGEMENT_PERMS.includes(p));

  if (overview && !hasManagementAccess) {
    return (
      <EmployeeWorkspace
        session={session}
        overview={overview}
        isOnline={canWrite}
        activeSection={
          activeSection === 'personal-attendance'
            ? 'personal-attendance'
            : activeSection === 'account' || activeSection === 'billing'
              ? 'account'
              : 'personal-overview'
        }
        onSelectSection={(sec) => selectSection(sec)}
        accountTab={activeAccountTab}
        onAccountTabChange={selectAccountTab}
        onSwitchCompany={handleSwitchCompany}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar
        session={session}
        permissions={permissions}
        activeSection={activeSection}
        onSelectSection={(sec) => selectSection(sec)}
        onSwitchCompany={handleSwitchCompany}
        onLogout={handleLogout}
      />
      <SidebarInset>
        <SiteHeader
          activeSection={activeSection}
          companyName={
            isAdminSection
              ? t('nav.groupAdminConsole')
              : (overview?.company.name ?? (hasCompany ? undefined : t('nav.platformAdmin')))
          }
          isOnline={isOnline}
          isRefreshing={loadingOverview}
          onRefresh={() => {
            if (isAdminSection) setAdminRefreshKey((k) => k + 1);
            else void refreshOverview();
          }}
          onSelectSection={(sec) => selectSection(sec)}
        />

        {!isAdminSection && isSubscriptionExpired && overview && (
          <SubscriptionBanner companyName={overview.company.name} />
        )}

        {activeSection === 'admin-overview' && session.user.isPlatformAdmin ? (
          <AdminOverviewView
            token={session.token}
            refreshKey={adminRefreshKey}
            onOpenClients={() => selectSection('admin-clients')}
            onOpenInvoices={() => selectSection('admin-invoices')}
          />
        ) : activeSection === 'admin-clients' && session.user.isPlatformAdmin ? (
          <AdminClientsView token={session.token} refreshKey={adminRefreshKey} />
        ) : activeSection === 'admin-invoices' && session.user.isPlatformAdmin ? (
          <AdminInvoicesView token={session.token} refreshKey={adminRefreshKey} />
        ) : activeSection === 'admin-users' && session.user.isPlatformAdmin ? (
          <AdminUsersView
            token={session.token}
            currentUserId={session.user.id}
            refreshKey={adminRefreshKey}
          />
        ) : !overview ? (
          <div className="p-4 lg:p-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        ) : activeSection === 'personal-overview' ? (
          <PersonalOverviewView
            session={session}
            companyId={overview.company.id}
            companyName={overview.company.name}
            onGoToAttendance={() => selectSection('personal-attendance')}
          />
        ) : activeSection === 'personal-attendance' ? (
          <PersonalAttendanceView
            session={session}
            companyId={overview.company.id}
            companyName={overview.company.name}
            isOnline={canWrite}
            onOpenSettings={
              permissions.includes('branches:manage')
                ? () => selectSection('hr-attendance-settings')
                : undefined
            }
          />
        ) : activeSection === 'branches' ? (
          <BranchesView
            token={session.token}
            companyId={overview.company.id}
            overview={overview}
            isOnline={canWrite}
            onRefresh={refreshOverview}
          />
        ) : activeSection === 'employees' ? (
          <EmployeesView
            token={session.token}
            companyId={overview.company.id}
            currentUserId={session.user.id}
            overview={overview}
            isOnline={canWrite}
            onRefresh={refreshOverview}
          />
        ) : activeSection === 'roles' ? (
          <RolesView
            token={session.token}
            companyId={overview.company.id}
            overview={overview}
            isOnline={canWrite}
            onRefresh={refreshOverview}
          />
        ) : activeSection === 'hr-monitor' ? (
          <EmployeeMonitorView
            token={session.token}
            companyId={overview.company.id}
            overview={overview}
            permissions={permissions}
            isOnline={canWrite}
          />
        ) : activeSection === 'hr-attendance-settings' ? (
          <AttendanceView
            token={session.token}
            companyId={overview.company.id}
            overview={overview}
            permissions={permissions}
            isOnline={canWrite}
            mode="settings"
          />
        ) : activeSection === 'account' ? (
          <AccountView
            session={session}
            overview={overview}
            activeTab={activeAccountTab}
            onTabChange={selectAccountTab}
          />
        ) : activeSection === 'billing' ? (
          <AccountView
            session={session}
            overview={overview}
            activeTab="subscription"
            onTabChange={selectAccountTab}
          />
        ) : isAdminSection ? null : (
          <RoadmapView section={activeSection} overview={overview} />
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}
