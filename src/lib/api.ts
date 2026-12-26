const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/primary/v1';

const SESSION_STORAGE_KEY = 'qubera.session.v1';
const OFFLINE_CACHE_PREFIX = 'qubera.cache.';

export interface CompanyMembership {
  companyId: string;
  companyName: string;
  companySlug: string;
  subscriptionStatus: string;
  employeeCode: string;
  roles: string[];
}

export interface SessionData {
  token: string;
  refreshToken: string;
  activeCompanyId: string | null;
  user: {
    id: string;
    name: string;
    username: string;
    email: string;
    phone: string | null;
    isPlatformAdmin: boolean;
  };
  companies: CompanyMembership[];
}

export function loadSession(): SessionData | null {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionData;
  } catch {
    return null;
  }
}

export function saveSession(session: SessionData): void {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

/**
 * Purges auth session AND all offline read-only cached tenant views upon logout,
 * enforcing Qubera's security policy ("cache dihapus saat logout").
 */
export async function clearSessionAndOfflineCache(): Promise<void> {
  localStorage.removeItem(SESSION_STORAGE_KEY);
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(OFFLINE_CACHE_PREFIX)) {
      localStorage.removeItem(key);
    }
  }
  if ('caches' in window) {
    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames
        .filter((name) => name.startsWith('qubera-'))
        .map((name) => caches.delete(name))
    );
  }
}

export async function apiLogin(identity: string, password: string): Promise<SessionData> {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity, password })
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.message ?? 'Login gagal');
  }

  const session: SessionData = {
    token: json.data.token,
    refreshToken: json.data.refreshToken,
    activeCompanyId: json.data.companies[0]?.companyId ?? null,
    user: json.data.user,
    companies: json.data.companies
  };
  saveSession(session);
  return session;
}

export async function apiLogout(refreshToken?: string): Promise<void> {
  try {
    if (refreshToken && navigator.onLine) {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      });
    }
  } finally {
    await clearSessionAndOfflineCache();
  }
}
