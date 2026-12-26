const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/primary/v1';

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

export interface BranchItem {
  id: string;
  name: string;
  code: string;
  address: string | null;
  timezone: string;
  isHeadquarters: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface EmployeeItem {
  id: string;
  userId: string;
  name: string;
  username: string;
  email: string | null;
  phone: string | null;
  photoUrl: string | null;
  employeeCode: string;
  employmentStatus: string;
  countsForBilling: boolean;
  joinedAt: string;
  roles: string[];
  branches: Array<{
    branchId: string;
    branchName: string;
    branchCode: string;
    isPrimary: boolean;
  }>;
}

export interface InvitationItem {
  id: string;
  email: string;
  roleSlug: string;
  status: string;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
}

export interface RoleItem {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: string[];
}

export interface PermissionCatalogItem {
  id: string;
  key: string;
  module: string;
  description: string;
}

export interface TenantOverviewData {
  company: {
    id: string;
    name: string;
    slug: string;
    subscriptionStatus: string;
    trialEndsAt: string | null;
  };
  branches: BranchItem[];
  employees: EmployeeItem[];
  invitations: InvitationItem[];
  roles: RoleItem[];
  permissionCatalog: PermissionCatalogItem[];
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

function tenantHeaders(token: string, companyId: string, json = false): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    'X-Company-Id': companyId,
    ...(json ? { 'Content-Type': 'application/json' } : {})
  };
}

export async function apiLogin(identity: string, password: string): Promise<SessionData> {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identity, password })
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.message ?? 'Sign in failed');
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

export async function apiRegisterCompany(payload: {
  name: string;
  username: string;
  email: string;
  password: string;
  phone?: string;
  companyName: string;
}): Promise<SessionData> {
  const regRes = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const regJson = await regRes.json();
  if (!regRes.ok) {
    throw new Error(regJson?.message ?? 'Registration failed');
  }

  return apiLogin(payload.username, payload.password);
}

export class UnauthorizedError extends Error {
  constructor(message = 'Session expired. Please sign in again.') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export async function apiRefreshSession(session: SessionData): Promise<SessionData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.refreshToken })
    });
    if (!res.ok) return null;
    const json = await res.json();
    const updated: SessionData = {
      ...session,
      token: json.data.token,
      refreshToken: json.data.refreshToken
    };
    saveSession(updated);
    return updated;
  } catch {
    return null;
  }
}

export async function apiFetchTenantOverview(
  token: string,
  companyId: string
): Promise<TenantOverviewData> {
  const headers = tenantHeaders(token, companyId);

  const [compRes, empRes, invRes, roleRes] = await Promise.all([
    fetch(`${API_BASE_URL}/company`, { headers }),
    fetch(`${API_BASE_URL}/employees`, { headers }),
    fetch(`${API_BASE_URL}/employees/invitations`, { headers }),
    fetch(`${API_BASE_URL}/roles`, { headers })
  ]);

  if (compRes.status === 401) {
    const compJson = await compRes.json().catch(() => null);
    throw new UnauthorizedError(compJson?.message ?? 'Session expired. Please sign in again.');
  }

  const [compJson, empJson, invJson, roleJson] = await Promise.all([
    compRes.json(),
    empRes.json(),
    invRes.json(),
    roleRes.json()
  ]);

  if (!compRes.ok) {
    throw new Error(compJson?.message ?? 'Failed to load company data');
  }

  const data: TenantOverviewData = {
    company: compJson.data.company,
    branches: compJson.data.branches ?? [],
    employees: empRes.ok ? (empJson.data ?? []) : [],
    invitations: invRes.ok ? (invJson.data ?? []) : [],
    roles: roleRes.ok ? (roleJson.data?.roles ?? []) : [],
    permissionCatalog: roleRes.ok ? (roleJson.data?.permissionCatalog ?? []) : []
  };

  // Persist read-only snapshot for offline viewing (wiped on logout)
  try {
    localStorage.setItem(`${OFFLINE_CACHE_PREFIX}overview.${companyId}`, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }

  return data;
}

export function loadCachedTenantOverview(companyId: string): TenantOverviewData | null {
  try {
    const raw = localStorage.getItem(`${OFFLINE_CACHE_PREFIX}overview.${companyId}`);
    return raw ? (JSON.parse(raw) as TenantOverviewData) : null;
  } catch {
    return null;
  }
}

export async function apiCreateBranch(
  token: string,
  companyId: string,
  payload: { name: string; code: string; address?: string }
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/company/branches`, {
    method: 'POST',
    headers: tenantHeaders(token, companyId, true),
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.message ?? 'Failed to create branch');
  }
}

export async function apiCreateEmployee(
  token: string,
  companyId: string,
  payload: {
    name: string;
    username: string;
    email?: string;
    phone?: string;
    photoUrl?: string;
    password?: string;
    roleSlug: string;
    branchId?: string;
  }
): Promise<{
  id: string;
  name: string;
  username: string;
  email: string | null;
  phone: string | null;
  photoUrl: string | null;
  employeeCode: string;
  roleSlug: string;
  branchId: string | null;
  temporaryPassword: string | null;
}> {
  const res = await fetch(`${API_BASE_URL}/employees`, {
    method: 'POST',
    headers: tenantHeaders(token, companyId, true),
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.message ?? 'Failed to add employee');
  }
  return json.data;
}

export async function apiDeleteEmployee(
  token: string,
  companyId: string,
  employeeId: string
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/employees/${encodeURIComponent(employeeId)}`, {
    method: 'DELETE',
    headers: tenantHeaders(token, companyId)
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.message ?? 'Failed to delete employee');
  }
}

export async function apiCreateInvitation(
  token: string,
  companyId: string,
  payload: { email: string; roleSlug: string; branchId?: string }
): Promise<{ invitationToken: string; email: string; roleSlug: string }> {
  const res = await fetch(`${API_BASE_URL}/employees/invitations`, {
    method: 'POST',
    headers: tenantHeaders(token, companyId, true),
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.message ?? 'Failed to create invitation');
  }
  return json.data;
}

export async function apiCreateRole(
  token: string,
  companyId: string,
  payload: { slug: string; name: string; description?: string; permissionKeys: string[] }
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/roles`, {
    method: 'POST',
    headers: tenantHeaders(token, companyId, true),
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.message ?? 'Failed to create role');
  }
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

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(amount);
}
