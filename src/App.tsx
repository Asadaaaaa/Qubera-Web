import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AppSidebar, type NavSection } from '@/components/app-sidebar';
import { LandingPage } from '@/components/landing-page';
import { LoginPage } from '@/components/login-page';
import { SiteHeader } from '@/components/site-header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { AccountView } from '@/components/views/account-view';
import { AttendanceView } from '@/components/views/attendance-view';
import { BranchesView } from '@/components/views/branches-view';
import { EmployeeWorkspace } from '@/components/views/employee-workspace';
import { EmployeesView } from '@/components/views/employees-view';
import { OverviewView } from '@/components/views/overview-view';
import { PersonalAttendanceView } from '@/components/views/personal-attendance-view';
import { PersonalOverviewView } from '@/components/views/personal-overview-view';
import { RoadmapView } from '@/components/views/roadmap-view';
import { RolesView } from '@/components/views/roles-view';
import {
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
import { useAppRouter } from '@/lib/router';

export default function App() {
  const { t } = useI18n();
  const { route, search, navigate } = useAppRouter();
  const isDemoMode = new URLSearchParams(search).get('demo') === '1';
  const [session, setSession] = useState<SessionData | null>(() => loadSession());
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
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

  // Route guards: /dashboard requires auth, /login redirects to /dashboard if authenticated
  useEffect(() => {
    if (route === '/dashboard' && !session) {
      navigate('/login', true);
    } else if (route === '/login' && session) {
      navigate('/dashboard', true);
    }
  }, [route, session, navigate]);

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
    setActiveSection('overview');
    navigate('/dashboard', true);
  }

  async function handleLogout() {
    const refreshToken = session?.refreshToken;
    setSession(null);
    setOverview(null);
    setActiveSection('overview');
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
  const hasManagementAccess =
    !overview || permissions.some((p) => MANAGEMENT_PERMS.includes(p));

  if (overview && !hasManagementAccess) {
    return (
      <EmployeeWorkspace
        session={session}
        overview={overview}
        isOnline={isOnline}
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
        onSelectSection={setActiveSection}
        onSwitchCompany={handleSwitchCompany}
        onLogout={handleLogout}
      />
      <SidebarInset>
        <SiteHeader
          activeSection={activeSection}
          companyName={overview?.company.name}
          isOnline={isOnline}
          isRefreshing={loadingOverview}
          onRefresh={() => void refreshOverview()}
          onSelectSection={setActiveSection}
        />

        {!overview ? (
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
            onGoToAttendance={() => setActiveSection('personal-attendance')}
          />
        ) : activeSection === 'personal-attendance' ? (
          <PersonalAttendanceView
            session={session}
            companyId={overview.company.id}
            companyName={overview.company.name}
            isOnline={isOnline}
            onOpenSettings={
              permissions.includes('branches:manage')
                ? () => setActiveSection('hr-attendance-settings')
                : undefined
            }
          />
        ) : activeSection === 'overview' ? (
          <OverviewView overview={overview} />
        ) : activeSection === 'branches' ? (
          <BranchesView
            token={session.token}
            companyId={overview.company.id}
            overview={overview}
            isOnline={isOnline}
            onRefresh={refreshOverview}
          />
        ) : activeSection === 'employees' ? (
          <EmployeesView
            token={session.token}
            companyId={overview.company.id}
            currentUserId={session.user.id}
            overview={overview}
            isOnline={isOnline}
            onRefresh={refreshOverview}
          />
        ) : activeSection === 'roles' ? (
          <RolesView
            token={session.token}
            companyId={overview.company.id}
            overview={overview}
            isOnline={isOnline}
            onRefresh={refreshOverview}
          />
        ) : activeSection === 'hr-monitor' ? (
          <AttendanceView
            token={session.token}
            companyId={overview.company.id}
            overview={overview}
            permissions={permissions}
            isOnline={isOnline}
            mode="monitor"
          />
        ) : activeSection === 'hr-attendance-settings' ? (
          <AttendanceView
            token={session.token}
            companyId={overview.company.id}
            overview={overview}
            permissions={permissions}
            isOnline={isOnline}
            mode="settings"
          />
        ) : activeSection === 'account' ? (
          <AccountView session={session} overview={overview} />
        ) : activeSection === 'billing' ? (
          <AccountView session={session} overview={overview} initialTab="subscription" />
        ) : (
          <RoadmapView section={activeSection} overview={overview} />
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}
