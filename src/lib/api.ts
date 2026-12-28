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
  expiresAt?: string | null;
  refreshExpiresAt?: string | null;
  activeCompanyId: string | null;
  user: {
    id: string;
    name: string;
    username: string;
    email: string | null;
    phone: string | null;
    photoUrl?: string | null;
    isPlatformAdmin: boolean;
  };
  companies: CompanyMembership[];
}

export interface MeResponseData {
  user: {
    id: string;
    name: string;
    username: string;
    email: string | null;
    phone: string | null;
    photoUrl: string | null;
    isActive: boolean;
    lastLoginAt: string | null;
    isPlatformAdmin: boolean;
    platformRole: string | null;
  };
  companies: CompanyMembership[];
  activeCompany: {
    companyId: string;
    employeeId: string;
    roles: string[];
    permissions: string[];
  } | null;
  session: {
    tokenId: string;
    issuedAt: string | null;
    expiresAt: string | null;
    ageHours: number;
    remainingHours: number | null;
    rotateAfterHours: number;
    ttlHours: number;
    shouldRefresh: boolean;
  };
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
  shiftId: string | null;
  shiftName: string | null;
  shiftCode: string | null;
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
  locations: Array<{
    locationId: string;
    locationName: string;
    branchId: string;
    branchName: string;
    radiusMeters: number;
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

export interface SubscriptionSummary {
  status: 'trial' | 'active' | 'expired' | 'archived';
  rawStatus: string;
  planType: 'per_seat' | 'monthly' | 'yearly';
  priceIdr: number;
  minSeats: number;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  archivedAt: string | null;
  isReadOnly: boolean;
  isArchived: boolean;
}

export interface CompanyInvoiceItem {
  id: string;
  invoiceNumber: string;
  periodStart: string;
  periodEnd: string;
  planType: string;
  seats: number | null;
  unitPriceIdr: number;
  amountIdr: number;
  status: 'unpaid' | 'paid' | 'void';
  issuedAt: string;
  dueAt: string;
  paidAt: string | null;
  notes: string | null;
}

export interface TenantOverviewData {
  company: {
    id: string;
    name: string;
    slug: string;
    subscriptionStatus: string;
    effectiveStatus?: 'trial' | 'active' | 'expired' | 'archived';
    planType?: 'per_seat' | 'monthly' | 'yearly';
    priceIdr?: number;
    minSeats?: number;
    trialEndsAt: string | null;
    currentPeriodEnd?: string | null;
    archivedAt?: string | null;
  };
  subscription?: SubscriptionSummary;
  rolesList: string[];
  permissions: string[];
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
    expiresAt: json.data.expiresAt ?? null,
    refreshExpiresAt: json.data.refreshExpiresAt ?? null,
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

let refreshInFlight: Promise<SessionData | null> | null = null;

export async function apiRefreshSession(session: SessionData): Promise<SessionData | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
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
        refreshToken: json.data.refreshToken,
        expiresAt: json.data.expiresAt ?? session.expiresAt ?? null,
        refreshExpiresAt: json.data.refreshExpiresAt ?? session.refreshExpiresAt ?? null
      };
      saveSession(updated);
      return updated;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function apiFetchMe(
  token: string,
  companyId?: string | null
): Promise<MeResponseData> {
  const headers: HeadersInit = {
    Authorization: `Bearer ${token}`,
    ...(companyId ? { 'X-Company-Id': companyId } : {})
  };
  const res = await fetch(`${API_BASE_URL}/auth/me`, { headers });
  const json = await res.json().catch(() => null);
  if (res.status === 401) {
    throw new UnauthorizedError(json?.message ?? 'Session expired. Please sign in again.');
  }
  if (!res.ok) {
    throw new Error(json?.message ?? 'Failed to fetch user profile');
  }
  return json.data as MeResponseData;
}

export async function apiFetchTenantOverview(
  token: string,
  companyId: string
): Promise<TenantOverviewData> {
  const headers = tenantHeaders(token, companyId);

  const compRes = await fetch(`${API_BASE_URL}/company`, { headers });
  if (compRes.status === 401) {
    const compJson = await compRes.json().catch(() => null);
    throw new UnauthorizedError(compJson?.message ?? 'Session expired. Please sign in again.');
  }

  const compJson = await compRes.json();
  if (!compRes.ok) {
    throw new Error(compJson?.message ?? 'Failed to load company data');
  }

  const permissions: string[] = Array.isArray(compJson.data?.permissions)
    ? compJson.data.permissions
    : [];
  const rolesList: string[] = Array.isArray(compJson.data?.roles) ? compJson.data.roles : [];

  const [empRes, invRes, roleRes] = await Promise.all([
    permissions.includes('employees:read')
      ? fetch(`${API_BASE_URL}/employees`, { headers })
      : Promise.resolve(null),
    permissions.includes('employees:invite')
      ? fetch(`${API_BASE_URL}/employees/invitations`, { headers })
      : Promise.resolve(null),
    permissions.includes('roles:read')
      ? fetch(`${API_BASE_URL}/roles`, { headers })
      : Promise.resolve(null)
  ]);

  const [empJson, invJson, roleJson] = await Promise.all([
    empRes ? empRes.json() : Promise.resolve(null),
    invRes ? invRes.json() : Promise.resolve(null),
    roleRes ? roleRes.json() : Promise.resolve(null)
  ]);

  const data: TenantOverviewData = {
    company: compJson.data.company,
    subscription: compJson.data.subscription,
    rolesList,
    permissions,
    branches: compJson.data.branches ?? [],
    employees: empRes?.ok ? (empJson?.data ?? []) : [],
    invitations: invRes?.ok ? (invJson?.data ?? []) : [],
    roles: roleRes?.ok ? (roleJson?.data?.roles ?? []) : [],
    permissionCatalog: roleRes?.ok ? (roleJson?.data?.permissionCatalog ?? []) : []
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
    shiftId?: string | null;
    locationIds?: string[];
    primaryLocationId?: string | null;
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

export async function apiAssignEmployeeShift(
  token: string,
  companyId: string,
  employeeId: string,
  shiftId: string | null
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/employees/${encodeURIComponent(employeeId)}/shift`, {
    method: 'PATCH',
    headers: tenantHeaders(token, companyId, true),
    body: JSON.stringify({ shiftId })
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.message ?? 'Failed to assign shift');
  }
}

export async function apiUpdateEmployeeAssignments(
  token: string,
  companyId: string,
  employeeId: string,
  payload: {
    branchIds?: string[];
    primaryBranchId?: string | null;
    locationIds: string[];
    primaryLocationId?: string | null;
    shiftId?: string | null;
  }
): Promise<void> {
  const res = await fetch(
    `${API_BASE_URL}/employees/${encodeURIComponent(employeeId)}/assignments`,
    {
      method: 'PATCH',
      headers: tenantHeaders(token, companyId, true),
      body: JSON.stringify(payload)
    }
  );
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.message ?? 'Failed to update employee assignments');
  }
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

// ---------------------------------------------------------------------------
// v1.0.1 HR Attendance
// ---------------------------------------------------------------------------

export interface LocationIpItem {
  id: string;
  branchLocationId: string;
  ipAddress: string;
  label: string | null;
  createdAt: string;
}

export interface AttendanceLocationItem {
  id: string;
  companyId: string;
  branchId: string;
  branchName: string;
  branchCode: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  requirePhoto: boolean;
  requireQr: boolean;
  requireWifi: boolean;
  isActive: boolean;
  isPrimary?: boolean;
  createdAt: string;
  ips: LocationIpItem[];
}

export interface ShiftItem {
  id: string;
  companyId: string;
  name: string;
  code: string;
  dayMode: 'fixed' | 'flexible';
  workDays: number[];
  targetDaysPerWeek: number;
  timeMode: 'fixed' | 'flexible';
  checkInOpenTime: string | null;
  checkInCloseTime: string | null;
  startTime: string;
  endTime: string;
  targetWorkMinutes: number;
  breakMinutes: number;
  graceMinutes: number;
  isOvernight: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface ShiftPayload {
  name: string;
  code: string;
  dayMode: 'fixed' | 'flexible';
  workDays: number[];
  targetDaysPerWeek: number;
  timeMode: 'fixed' | 'flexible';
  checkInOpenTime?: string;
  checkInCloseTime?: string;
  startTime?: string;
  endTime?: string;
  targetWorkMinutes: number;
  breakMinutes: number;
  graceMinutes?: number;
}

export interface AttendanceRecordItem {
  id: string;
  workDate: string;
  status: string;
  expectedMinutes?: number | null;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeUsername: string;
  employeePhotoUrl: string | null;
  locationName: string | null;
  branchName: string | null;
  shiftName: string | null;
  clockInAt: string | null;
  clockOutAt: string | null;
  clockInLat: number | null;
  clockInLng: number | null;
  clockInDistanceMeters: number | null;
  clockInWithinRadius: boolean | null;
  clockInPhotoUrl: string | null;
  clockInReason: string | null;
  clockInQrVerified: boolean | null;
  clockInWifiVerified: boolean | null;
  clockOutDistanceMeters: number | null;
  clockOutWithinRadius: boolean | null;
  clockOutPhotoUrl: string | null;
  clockOutReason: string | null;
}

export interface AttendanceApprovalItem {
  id: string;
  attendanceId: string;
  type: string;
  status: string;
  reason: string;
  photoUrl: string | null;
  reviewerNote: string | null;
  decidedAt: string | null;
  createdAt: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  employeeUsername: string;
  employeePhotoUrl: string | null;
  workDate: string;
  clockInAt: string | null;
  clockInDistanceMeters: number | null;
  locationName: string | null;
}

export interface TodayAttendanceSummary {
  id: string;
  workDate: string;
  status: string;
  branchLocationId: string | null;
  shiftId: string | null;
  clockInAt: string | null;
  clockOutAt: string | null;
  clockInWithinRadius: boolean | null;
  clockInDistanceMeters: number | null;
}

export interface AttendanceOverviewData {
  today: string;
  scope?: 'company' | 'self';
  assignedShift?: ShiftItem | null;
  defaultLocationId?: string | null;
  todayAttendance: TodayAttendanceSummary | null;
  locations: AttendanceLocationItem[];
  allLocations?: AttendanceLocationItem[];
  shifts: ShiftItem[];
  records: AttendanceRecordItem[];
  approvals: AttendanceApprovalItem[];
}

export interface LocationQrData {
  locationId: string;
  locationName: string;
  token: string;
  expiresAt: string;
  windowSeconds: number;
}

export async function apiFetchAttendanceOverview(
  token: string,
  companyId: string,
  month?: string
): Promise<AttendanceOverviewData> {
  const qs = month ? `?month=${encodeURIComponent(month)}` : '';
  const res = await fetch(`${API_BASE_URL}/attendance/overview${qs}`, {
    headers: tenantHeaders(token, companyId)
  });
  const json = await res.json();
  if (res.status === 401) {
    throw new UnauthorizedError(json?.message ?? 'Session expired. Please sign in again.');
  }
  if (!res.ok) {
    throw new Error(json?.message ?? 'Failed to load attendance data');
  }
  return json.data as AttendanceOverviewData;
}

export async function apiCreateAttendanceLocation(
  token: string,
  companyId: string,
  payload: {
    branchId: string;
    name: string;
    latitude: number;
    longitude: number;
    radiusMeters: number;
    requirePhoto: boolean;
    requireQr: boolean;
    requireWifi: boolean;
  }
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/attendance/locations`, {
    method: 'POST',
    headers: tenantHeaders(token, companyId, true),
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.message ?? 'Failed to create location');
}

export async function apiDeleteAttendanceLocation(
  token: string,
  companyId: string,
  locationId: string
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/attendance/locations/${encodeURIComponent(locationId)}`, {
    method: 'DELETE',
    headers: tenantHeaders(token, companyId)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.message ?? 'Failed to delete location');
}

export async function apiFetchLocationQr(
  token: string,
  companyId: string,
  locationId: string
): Promise<LocationQrData> {
  const res = await fetch(
    `${API_BASE_URL}/attendance/locations/${encodeURIComponent(locationId)}/qr`,
    { headers: tenantHeaders(token, companyId) }
  );
  const json = await res.json();
  if (!res.ok) throw new Error(json?.message ?? 'Failed to generate QR token');
  return json.data as LocationQrData;
}

export async function apiAddLocationIp(
  token: string,
  companyId: string,
  locationId: string,
  payload: { ipAddress: string; label?: string }
): Promise<void> {
  const res = await fetch(
    `${API_BASE_URL}/attendance/locations/${encodeURIComponent(locationId)}/ips`,
    {
      method: 'POST',
      headers: tenantHeaders(token, companyId, true),
      body: JSON.stringify(payload)
    }
  );
  const json = await res.json();
  if (!res.ok) throw new Error(json?.message ?? 'Failed to add WiFi IP');
}

export async function apiDeleteLocationIp(
  token: string,
  companyId: string,
  ipId: string
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/attendance/locations/ips/${encodeURIComponent(ipId)}`, {
    method: 'DELETE',
    headers: tenantHeaders(token, companyId)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.message ?? 'Failed to remove WiFi IP');
}

export async function apiCreateShift(
  token: string,
  companyId: string,
  payload: ShiftPayload
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/attendance/shifts`, {
    method: 'POST',
    headers: tenantHeaders(token, companyId, true),
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.message ?? 'Failed to create shift');
}

export async function apiUpdateShift(
  token: string,
  companyId: string,
  shiftId: string,
  payload: ShiftPayload
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/attendance/shifts/${encodeURIComponent(shiftId)}`, {
    method: 'PUT',
    headers: tenantHeaders(token, companyId, true),
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.message ?? 'Failed to update shift');
}

export async function apiDeleteShift(
  token: string,
  companyId: string,
  shiftId: string
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/attendance/shifts/${encodeURIComponent(shiftId)}`, {
    method: 'DELETE',
    headers: tenantHeaders(token, companyId)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.message ?? 'Failed to delete shift');
}

export async function apiClockAction(
  token: string,
  companyId: string,
  action: 'in' | 'out',
  payload: {
    branchLocationId: string;
    latitude: number;
    longitude: number;
    shiftId?: string;
    qrToken?: string;
    photoUrl?: string;
    reason?: string;
  }
): Promise<{ withinRadius: boolean; distanceMeters: number; status?: string }> {
  const endpoint = action === 'in' ? 'clock-in' : 'clock-out';
  const res = await fetch(`${API_BASE_URL}/attendance/${endpoint}`, {
    method: 'POST',
    headers: tenantHeaders(token, companyId, true),
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.message ?? `Failed to clock ${action}`);
  return {
    withinRadius: Boolean(json.data?.withinRadius),
    distanceMeters: Number(json.data?.distanceMeters ?? 0),
    status: json.data?.attendance?.status
  };
}

export async function apiDecideApproval(
  token: string,
  companyId: string,
  approvalId: string,
  payload: { decision: 'approved' | 'rejected'; note?: string }
): Promise<void> {
  const res = await fetch(
    `${API_BASE_URL}/attendance/approvals/${encodeURIComponent(approvalId)}/decision`,
    {
      method: 'POST',
      headers: tenantHeaders(token, companyId, true),
      body: JSON.stringify(payload)
    }
  );
  const json = await res.json();
  if (!res.ok) throw new Error(json?.message ?? 'Failed to submit decision');
}

export type AttendanceStatusType =
  | 'present'
  | 'late'
  | 'permission'
  | 'sick'
  | 'day_off'
  | 'leave'
  | 'absent';

export async function apiSetAttendanceStatus(
  token: string,
  companyId: string,
  payload: {
    employeeId: string;
    workDate: string;
    status: AttendanceStatusType;
    reason?: string;
    photoUrl?: string;
  }
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/attendance/records`, {
    method: 'POST',
    headers: tenantHeaders(token, companyId, true),
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.message ?? 'Failed to save attendance status');
}

export async function apiSubmitLeaveRequest(
  token: string,
  companyId: string,
  payload: {
    workDate: string;
    type: 'permission' | 'sick' | 'leave';
    reason: string;
    photoUrl?: string;
  }
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/attendance/requests`, {
    method: 'POST',
    headers: tenantHeaders(token, companyId, true),
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.message ?? 'Failed to submit request');
}

// ==========================================
// Client Subscription Invoices
// ==========================================

export async function apiFetchCompanyInvoices(
  token: string,
  companyId: string
): Promise<CompanyInvoiceItem[]> {
  const res = await fetch(`${API_BASE_URL}/company/invoices`, {
    headers: tenantHeaders(token, companyId)
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to fetch invoices');
  return (json?.data ?? []) as CompanyInvoiceItem[];
}

// ==========================================
// Platform Superadmin API
// ==========================================

export type PlatformPlanType = 'per_seat' | 'monthly' | 'yearly';

export interface PlatformOwnerSummary {
  id: string;
  name: string;
  username: string;
  email: string | null;
  phone: string | null;
  isActive?: boolean;
}

export interface PlatformCompanyItem {
  id: string;
  name: string;
  slug: string;
  subscriptionStatus: string;
  effectiveStatus: 'trial' | 'active' | 'expired' | 'archived';
  planType: PlatformPlanType;
  priceIdr: number;
  minSeats: number;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  archivedAt: string | null;
  contactName: string | null;
  contactPhone: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  activeSeats: number;
  billedSeats: number;
  branchCount: number;
  estimatedMonthlyIdr: number;
  unpaidInvoicesCount?: number;
  unpaidAmountIdr?: number;
  owner: PlatformOwnerSummary | null;
}

export interface PlatformInvoiceItem extends CompanyInvoiceItem {
  companyId: string;
  companyName: string;
  companySlug: string;
}

export interface PlatformCompanyDetail extends PlatformCompanyItem {
  invoices: PlatformInvoiceItem[];
}

export interface PlatformOverviewData {
  kpis: {
    totalClients: number;
    trialClients: number;
    activeClients: number;
    expiredClients: number;
    archivedClients: number;
    estimatedMrrIdr: number;
    unpaidInvoicesCount: number;
    unpaidTotalIdr: number;
  };
  expiringTrials: PlatformCompanyItem[];
  unpaidInvoices: PlatformInvoiceItem[];
}

export interface PlatformUserItem {
  id: string;
  name: string;
  username: string;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  isPlatformAdmin: boolean;
  platformLevel: string | null;
  companies: Array<{
    companyId: string;
    companyName: string;
    companySlug: string;
    isArchived: boolean;
    roles: string[];
  }>;
}

function platformHeaders(token: string, json = false): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {})
  };
}

export async function apiFetchPlatformOverview(token: string): Promise<PlatformOverviewData> {
  const res = await fetch(`${API_BASE_URL}/platform/overview`, {
    headers: platformHeaders(token)
  });
  const json = await res.json().catch(() => null);
  if (res.status === 401) throw new UnauthorizedError(json?.message ?? 'Session expired');
  if (!res.ok) throw new Error(json?.message ?? 'Failed to load admin overview');
  return json.data as PlatformOverviewData;
}

export async function apiFetchPlatformCompanies(token: string): Promise<PlatformCompanyItem[]> {
  const res = await fetch(`${API_BASE_URL}/platform/companies`, {
    headers: platformHeaders(token)
  });
  const json = await res.json().catch(() => null);
  if (res.status === 401) throw new UnauthorizedError(json?.message ?? 'Session expired');
  if (!res.ok) throw new Error(json?.message ?? 'Failed to load clients');
  return (json.data ?? []) as PlatformCompanyItem[];
}

export async function apiFetchPlatformCompanyDetail(
  token: string,
  companyId: string
): Promise<PlatformCompanyDetail> {
  const res = await fetch(`${API_BASE_URL}/platform/companies/${encodeURIComponent(companyId)}`, {
    headers: platformHeaders(token)
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to load client details');
  return json.data as PlatformCompanyDetail;
}

export async function apiCreatePlatformCompany(
  token: string,
  payload: {
    companyName: string;
    companySlug?: string;
    planType: PlatformPlanType;
    priceIdr: number;
    minSeats: number;
    trialDays?: number | null;
    contactName?: string;
    contactPhone?: string;
    notes?: string;
    headquartersName?: string;
    ownerName: string;
    ownerUsername: string;
    ownerEmail?: string;
    ownerPhone?: string;
    ownerPassword?: string;
  }
): Promise<{
  company: PlatformCompanyItem;
  owner: PlatformOwnerSummary;
  temporaryPassword: string | null;
}> {
  const res = await fetch(`${API_BASE_URL}/platform/companies`, {
    method: 'POST',
    headers: platformHeaders(token, true),
    body: JSON.stringify(payload)
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to create client');
  return json.data;
}

export async function apiUpdatePlatformCompany(
  token: string,
  companyId: string,
  payload: {
    name?: string;
    planType?: PlatformPlanType;
    priceIdr?: number;
    minSeats?: number;
    contactName?: string | null;
    contactPhone?: string | null;
    notes?: string | null;
  }
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/platform/companies/${encodeURIComponent(companyId)}`, {
    method: 'PATCH',
    headers: platformHeaders(token, true),
    body: JSON.stringify(payload)
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to update client');
}

export async function apiSetCompanyTrial(
  token: string,
  companyId: string,
  payload: { days?: number | null; endsAt?: string | null }
): Promise<void> {
  const res = await fetch(
    `${API_BASE_URL}/platform/companies/${encodeURIComponent(companyId)}/trial`,
    {
      method: 'POST',
      headers: platformHeaders(token, true),
      body: JSON.stringify(payload)
    }
  );
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to set trial');
}

export async function apiActivatePlatformCompany(
  token: string,
  companyId: string,
  payload: { periodEnd?: string | null } = {}
): Promise<void> {
  const res = await fetch(
    `${API_BASE_URL}/platform/companies/${encodeURIComponent(companyId)}/activate`,
    {
      method: 'POST',
      headers: platformHeaders(token, true),
      body: JSON.stringify(payload)
    }
  );
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to activate client');
}

export async function apiExpirePlatformCompany(token: string, companyId: string): Promise<void> {
  const res = await fetch(
    `${API_BASE_URL}/platform/companies/${encodeURIComponent(companyId)}/expire`,
    {
      method: 'POST',
      headers: platformHeaders(token)
    }
  );
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to expire client');
}

export async function apiArchivePlatformCompany(token: string, companyId: string): Promise<void> {
  const res = await fetch(
    `${API_BASE_URL}/platform/companies/${encodeURIComponent(companyId)}/archive`,
    {
      method: 'POST',
      headers: platformHeaders(token)
    }
  );
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to archive client');
}

export async function apiRestorePlatformCompany(token: string, companyId: string): Promise<void> {
  const res = await fetch(
    `${API_BASE_URL}/platform/companies/${encodeURIComponent(companyId)}/restore`,
    {
      method: 'POST',
      headers: platformHeaders(token)
    }
  );
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to restore client');
}

export async function apiFetchPlatformInvoices(
  token: string,
  filters: { companyId?: string; status?: string } = {}
): Promise<PlatformInvoiceItem[]> {
  const params = new URLSearchParams();
  if (filters.companyId) params.set('companyId', filters.companyId);
  if (filters.status) params.set('status', filters.status);
  const qs = params.toString();
  const res = await fetch(`${API_BASE_URL}/platform/invoices${qs ? `?${qs}` : ''}`, {
    headers: platformHeaders(token)
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to load invoices');
  return (json.data ?? []) as PlatformInvoiceItem[];
}

export async function apiCreatePlatformInvoice(
  token: string,
  companyId: string,
  payload: {
    periodStart: string;
    periodEnd: string;
    dueAt?: string;
    amountOverride?: number | null;
    notes?: string | null;
  }
): Promise<PlatformInvoiceItem> {
  const res = await fetch(
    `${API_BASE_URL}/platform/companies/${encodeURIComponent(companyId)}/invoices`,
    {
      method: 'POST',
      headers: platformHeaders(token, true),
      body: JSON.stringify(payload)
    }
  );
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to create invoice');
  return json.data as PlatformInvoiceItem;
}

export async function apiUpdatePlatformInvoice(
  token: string,
  invoiceId: string,
  payload: { status: 'unpaid' | 'paid' | 'void'; notes?: string | null }
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/platform/invoices/${encodeURIComponent(invoiceId)}`, {
    method: 'PATCH',
    headers: platformHeaders(token, true),
    body: JSON.stringify(payload)
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to update invoice');
}

export async function apiFetchPlatformUsers(token: string): Promise<PlatformUserItem[]> {
  const res = await fetch(`${API_BASE_URL}/platform/users`, {
    headers: platformHeaders(token)
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to load users');
  return (json.data ?? []) as PlatformUserItem[];
}

export async function apiUpdatePlatformUserStatus(
  token: string,
  userId: string,
  isActive: boolean
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/platform/users/${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    headers: platformHeaders(token, true),
    body: JSON.stringify({ isActive })
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to update user status');
}

export async function apiResetPlatformUserPassword(
  token: string,
  userId: string
): Promise<{ userId: string; username: string; temporaryPassword: string }> {
  const res = await fetch(
    `${API_BASE_URL}/platform/users/${encodeURIComponent(userId)}/reset-password`,
    {
      method: 'POST',
      headers: platformHeaders(token)
    }
  );
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? 'Failed to reset user password');
  return json.data;
}
