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

  useEffect(() => {
    const handlePop = () => {
      setRoute(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const navigate = useCallback((to: AppRoute, replace = false) => {
    if (window.location.pathname !== to) {
      if (replace) {
        window.history.replaceState(null, '', to);
      } else {
        window.history.pushState(null, '', to);
      }
    }
    setRoute(to);
  }, []);

  return { route, navigate };
}
