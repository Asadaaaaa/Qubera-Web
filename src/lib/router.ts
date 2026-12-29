import { useCallback, useEffect, useState } from 'react';
import type { NavSection } from '@/components/app-sidebar';
import type { AccountTab } from '@/components/views/account-view';

export type AppRoute = '/' | '/login' | '/dashboard';

export const SECTION_PATHS: Record<NavSection, string> = {
  'admin-overview': '/dashboard/admin/overview',
  'admin-clients': '/dashboard/admin/clients',
  'admin-invoices': '/dashboard/admin/invoices',
  'admin-users': '/dashboard/admin/users',
  'personal-overview': '/dashboard/personal/overview',
  'personal-attendance': '/dashboard/personal/attendance',
  branches: '/dashboard/organization/branches',
  employees: '/dashboard/organization/employees',
  roles: '/dashboard/organization/roles',
  'hr-monitor': '/dashboard/hr/monitor',
  'hr-attendance-settings': '/dashboard/hr/attendance-settings',
  payroll: '/dashboard/hr/payroll',
  account: '/dashboard/account',
  billing: '/dashboard/account/subscription',
  inbox: '/dashboard/inbox',
  announcements: '/dashboard/announcements',
  settings: '/dashboard/settings'
};

export const ACCOUNT_TAB_PATHS: Record<AccountTab, string> = {
  account: '/dashboard/account',
  subscription: '/dashboard/account/subscription',
  preferences: '/dashboard/account/preferences',
  security: '/dashboard/account/security'
};

const PATH_TO_SECTION: Record<string, { section: NavSection; accountTab?: AccountTab }> = {
  '/dashboard/admin': { section: 'admin-overview' },
  '/dashboard/admin/overview': { section: 'admin-overview' },
  '/dashboard/admin/clients': { section: 'admin-clients' },
  '/dashboard/admin/invoices': { section: 'admin-invoices' },
  '/dashboard/admin/users': { section: 'admin-users' },
  '/dashboard/personal': { section: 'personal-overview' },
  '/dashboard/personal/overview': { section: 'personal-overview' },
  '/dashboard/personal/attendance': { section: 'personal-attendance' },
  '/dashboard/organization/branches': { section: 'branches' },
  '/dashboard/organization/employees': { section: 'employees' },
  '/dashboard/organization/roles': { section: 'roles' },
  '/dashboard/hr/monitor': { section: 'hr-monitor' },
  '/dashboard/hr/attendance-settings': { section: 'hr-attendance-settings' },
  '/dashboard/hr/payroll': { section: 'payroll' },
  '/dashboard/account': { section: 'account', accountTab: 'account' },
  '/dashboard/account/profile': { section: 'account', accountTab: 'account' },
  '/dashboard/account/subscription': { section: 'account', accountTab: 'subscription' },
  '/dashboard/account/preferences': { section: 'account', accountTab: 'preferences' },
  '/dashboard/account/security': { section: 'account', accountTab: 'security' },
  '/dashboard/billing': { section: 'account', accountTab: 'subscription' },
  '/dashboard/inbox': { section: 'inbox' },
  '/dashboard/announcements': { section: 'announcements' },
  '/dashboard/settings': { section: 'settings' }
};

function cleanPathname(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

function normalizeRoute(pathname: string): AppRoute {
  const clean = cleanPathname(pathname);
  if (clean === '/login') return '/login';
  if (clean === '/dashboard' || clean.startsWith('/dashboard/')) return '/dashboard';
  return '/';
}

export function sectionToPath(section: NavSection): string {
  return SECTION_PATHS[section];
}

export function parseDashboardPath(
  pathname: string
): { section: NavSection | null; accountTab?: AccountTab } {
  const clean = cleanPathname(pathname);
  return PATH_TO_SECTION[clean] ?? { section: null };
}

export function useAppRouter() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? cleanPathname(window.location.pathname) : '/'
  );
  const [search, setSearch] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.search : ''
  );

  useEffect(() => {
    const handlePop = () => {
      setPathname(cleanPathname(window.location.pathname));
      setSearch(window.location.search);
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const navigate = useCallback((to: string, replace = false, nextSearch = '') => {
    const cleanTo = cleanPathname(to);
    const fullUrl = `${cleanTo}${nextSearch}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== fullUrl) {
      if (replace) {
        window.history.replaceState(null, '', fullUrl);
      } else {
        window.history.pushState(null, '', fullUrl);
      }
    }
    setPathname(cleanTo);
    setSearch(nextSearch);
  }, []);

  const route = normalizeRoute(pathname);

  return { route, pathname, search, navigate };
}
