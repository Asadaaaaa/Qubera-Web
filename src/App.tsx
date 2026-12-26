import { useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  GitBranch,
  KeyRound,
  LogOut,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
  Users,
  WifiOff
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import {
  apiCreateBranch,
  apiFetchTenantOverview,
  apiLogin,
  apiLogout,
  apiRegisterCompany,
  loadSession,
  saveSession,
  type SessionData,
  type TenantOverviewData
} from '@/lib/api';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [session, setSession] = useState<SessionData | null>(() => loadSession());
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login form
  const [identity, setIdentity] = useState('mika');
  const [password, setPassword] = useState('DemoPassword2026');

  // Register form
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regCompany, setRegCompany] = useState('');

  // Dashboard data
  const [overview, setOverview] = useState<TenantOverviewData | null>(null);
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  useEffect(() => {
    if (!session?.token || !session.activeCompanyId) {
      setOverview(null);
      return;
    }
    let cancelled = false;
    apiFetchTenantOverview(session.token, session.activeCompanyId)
      .then((data) => {
        if (!cancelled) setOverview(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Gagal memuat workspace');
      });
    return () => {
      cancelled = true;
    };
  }, [session?.token, session?.activeCompanyId]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const nextSession = await apiLogin(identity, password);
      setSession(nextSession);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke Qubera');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const nextSession = await apiRegisterCompany({
        name: regName,
        username: regUsername,
        email: regEmail,
        password: regPassword,
        companyName: regCompany
      });
      setSession(nextSession);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pendaftaran gagal');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddBranch(e: FormEvent) {
    e.preventDefault();
    if (!session?.activeCompanyId) return;
    setError(null);
    try {
      await apiCreateBranch(session.token, session.activeCompanyId, {
        name: branchName,
        code: branchCode
      });
      setBranchName('');
      setBranchCode('');
      const refreshed = await apiFetchTenantOverview(session.token, session.activeCompanyId);
      setOverview(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat cabang');
    }
  }

  async function handleLogout() {
    await apiLogout(session?.refreshToken);
    setSession(null);
    setOverview(null);
  }

  function handleSwitchCompany(companyId: string) {
    if (!session) return;
    const updated = { ...session, activeCompanyId: companyId };
    saveSession(updated);
    setSession(updated);
  }

  const activeCompany = session?.companies.find(
    (c) => c.companyId === session.activeCompanyId
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="size-7 rounded-md bg-primary text-primary-foreground grid place-items-center font-semibold text-sm">
            Q
          </div>
          <span className="font-semibold tracking-tight">Qubera</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
            P0 Multi-Tenant Foundation
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!isOnline && (
            <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md bg-muted text-muted-foreground border border-border">
              <WifiOff className="size-3.5" />
              Mode Offline (Hanya Baca)
            </span>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-md border border-border hover:bg-accent transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
          {session && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-md border border-border hover:bg-accent transition-colors cursor-pointer"
            >
              <LogOut className="size-3.5" />
              Keluar
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 grid place-items-center p-6">
        {!session ? (
          <div className="w-full max-w-sm rounded-xl border border-border bg-card text-card-foreground p-6 shadow-xs">
            <div className="grid grid-cols-2 gap-1 p-1 mb-5 rounded-lg bg-muted text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-1.5 rounded-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-background text-foreground shadow-2xs'
                    : 'text-muted-foreground'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`py-1.5 rounded-md transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-background text-foreground shadow-2xs'
                    : 'text-muted-foreground'
                }`}
              >
                Daftar Perusahaan
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1">
                  <h1 className="text-lg font-semibold tracking-tight">Masuk ke Qubera</h1>
                  <p className="text-xs text-muted-foreground">
                    Satu kolom identitas (username atau email). Akun dev siap pakai telah diisi.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="identity" className="text-xs font-medium">
                    Username atau Email
                  </label>
                  <input
                    id="identity"
                    type="text"
                    required
                    value={identity}
                    onChange={(e) => setIdentity(e.target.value)}
                    placeholder="mika atau mika@qubera.local"
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="password" className="text-xs font-medium">
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>

                {error && (
                  <p className="text-xs text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-md bg-primary text-primary-foreground py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                >
                  {loading ? 'Memverifikasi...' : 'Masuk'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="space-y-1">
                  <h1 className="text-lg font-semibold tracking-tight">Tenant Perusahaan Baru</h1>
                  <p className="text-xs text-muted-foreground">
                    Membuat perusahaan terisolasi (PostgreSQL RLS) beserta role bawaan.
                  </p>
                </div>

                <input
                  type="text"
                  required
                  placeholder="Nama Lengkap Owner"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Username (mis. budi_hr)"
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
                <input
                  type="email"
                  required
                  placeholder="Email Kerja"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  placeholder="Password (min. 8 karakter)"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Nama Perusahaan (mis. PT Maju Jaya)"
                  value={regCompany}
                  onChange={(e) => setRegCompany(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />

                {error && (
                  <p className="text-xs text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-md bg-primary text-primary-foreground py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                >
                  {loading ? 'Mendaftarkan...' : 'Buat Perusahaan & Masuk'}
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="w-full max-w-4xl space-y-6">
            <div className="rounded-xl border border-border bg-card text-card-foreground p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="size-10 rounded-lg bg-secondary grid place-items-center">
                  <Building2 className="size-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">
                    {overview?.company.name ?? activeCompany?.companyName}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {session.user.name} (@{session.user.username}) · Kode:{' '}
                    {activeCompany?.employeeCode} · Langganan:{' '}
                    <span className="uppercase font-medium">
                      {overview?.company.subscriptionStatus ?? activeCompany?.subscriptionStatus}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {session.companies.length > 1 && (
                  <select
                    value={session.activeCompanyId ?? ''}
                    onChange={(e) => handleSwitchCompany(e.target.value)}
                    className="text-xs rounded-md border border-input bg-background px-2.5 py-1.5"
                  >
                    {session.companies.map((c) => (
                      <option key={c.companyId} value={c.companyId}>
                        {c.companyName}
                      </option>
                    ))}
                  </select>
                )}
                {activeCompany?.roles.map((role) => (
                  <span
                    key={role}
                    className="text-xs px-2.5 py-1 rounded-md bg-primary text-primary-foreground font-medium"
                  >
                    {role}
                  </span>
                ))}
                {session.user.isPlatformAdmin && (
                  <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md bg-secondary text-secondary-foreground font-medium">
                    <ShieldCheck className="size-3.5" />
                    Platform Admin
                  </span>
                )}
              </div>
            </div>

            {error && (
              <p className="text-xs text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-4 py-2.5">
                {error}
              </p>
            )}

            <div className="grid md:grid-cols-3 gap-4">
              {/* Branches Card */}
              <div className="rounded-xl border border-border bg-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GitBranch className="size-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold">Cabang ({overview?.branches.length ?? 0})</h3>
                  </div>
                </div>
                <ul className="space-y-2 text-xs">
                  {overview?.branches.map((b) => (
                    <li
                      key={b.id}
                      className="rounded-lg border border-border bg-muted/40 px-3 py-2 flex items-center justify-between"
                    >
                      <span className="font-medium">{b.name}</span>
                      <span className="px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground font-mono">
                        {b.code}
                      </span>
                    </li>
                  ))}
                </ul>
                <form onSubmit={handleAddBranch} className="pt-2 border-t border-border space-y-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      required
                      placeholder="Nama cabang"
                      value={branchName}
                      onChange={(e) => setBranchName(e.target.value)}
                      className="col-span-2 rounded-md border border-input bg-background px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="BDG"
                      value={branchCode}
                      onChange={(e) => setBranchCode(e.target.value)}
                      className="rounded-md border border-input bg-background px-2.5 py-1.5 text-xs uppercase"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1 rounded-md bg-secondary text-secondary-foreground py-1.5 text-xs font-medium hover:opacity-90 cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                    Tambah Cabang
                  </button>
                </form>
              </div>

              {/* Employees Card */}
              <div className="rounded-xl border border-border bg-card p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Users className="size-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold">Pegawai ({overview?.employees.length ?? 0})</h3>
                </div>
                <ul className="space-y-2 text-xs">
                  {overview?.employees.map((emp) => (
                    <li
                      key={emp.id}
                      className="rounded-lg border border-border bg-muted/40 px-3 py-2 space-y-0.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{emp.name}</span>
                        <span className="font-mono text-muted-foreground">{emp.employeeCode}</span>
                      </div>
                      <p className="text-muted-foreground">
                        @{emp.username} · {emp.roles.join(', ')}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              {/* RBAC Roles Card */}
              <div className="rounded-xl border border-border bg-card p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <KeyRound className="size-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold">Role & RBAC ({overview?.roles.length ?? 0})</h3>
                </div>
                <ul className="space-y-2 text-xs">
                  {overview?.roles.map((r) => (
                    <li
                      key={r.id}
                      className="rounded-lg border border-border bg-muted/40 px-3 py-2 flex items-center justify-between"
                    >
                      <div>
                        <p className="font-medium">{r.name}</p>
                        <p className="text-muted-foreground font-mono">{r.slug}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                        {r.permissions.length} izin
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
