import { useCallback, useEffect, useState } from 'react';

export type AppRoute = '/' | '/login' | '/dashboard';

function normalizePath(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/login') return '/login';
  if (clean === '/dashboard' || clean.startsWith('/dashboard/')) return '/dashboard';
  return '/';
}

export function useAppRouter() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? normalizePath(window.location.pathname) : '/'
  );
  const [search, setSearch] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.search : ''
  );

  useEffect(() => {
    const handlePop = () => {
      setRoute(normalizePath(window.location.pathname));
      setSearch(window.location.search);
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const navigate = useCallback((to: AppRoute, replace = false, nextSearch = '') => {
    const fullUrl = `${to}${nextSearch}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== fullUrl) {
      if (replace) {
        window.history.replaceState(null, '', fullUrl);
      } else {
        window.history.pushState(null, '', fullUrl);
      }
    }
    setRoute(to);
    setSearch(nextSearch);
  }, []);

  return { route, search, navigate };
}
