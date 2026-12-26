import { useState, type FormEvent } from 'react';
import { Building2, LogOut, Moon, ShieldCheck, Sun, WifiOff } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import {
  apiLogin,
  apiLogout,
  loadSession,
  saveSession,
  type SessionData
} from '@/lib/api';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [session, setSession] = useState<SessionData | null>(() => loadSession());
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    if (!isOnline) {
      setError('Login wajib terhubung ke internet.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const nextSession = await apiLogin(identity, password);
      setSession(nextSession);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke Qubera');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await apiLogout(session?.refreshToken);
    setSession(null);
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
            P0 Foundation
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
            className="p-2 rounded-md border border-border hover:bg-accent transition-colors"
          >
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
          {session && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-md border border-border hover:bg-accent transition-colors"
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
            <div className="space-y-1 mb-6">
              <h1 className="text-lg font-semibold tracking-tight">Masuk ke Qubera</h1>
              <p className="text-sm text-muted-foreground">
                Gunakan satu kolom identitas (username atau email) Anda.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="identity" className="text-xs font-medium">
                  Username atau Email
                </label>
                <input
                  id="identity"
                  type="text"
                  required
                  autoComplete="username"
                  value={identity}
                  onChange={(e) => setIdentity(e.target.value)}
                  placeholder="mika_alpha atau nama@perusahaan.id"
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
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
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
                className="w-full rounded-md bg-primary text-primary-foreground py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {loading ? 'Memverifikasi...' : 'Masuk'}
              </button>
            </form>
          </div>
        ) : (
          <div className="w-full max-w-2xl rounded-xl border border-border bg-card text-card-foreground p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h2 className="text-lg font-semibold">{session.user.name}</h2>
                <p className="text-sm text-muted-foreground">
                  @{session.user.username} · {session.user.email}
                </p>
              </div>
              {session.user.isPlatformAdmin && (
                <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-primary text-primary-foreground font-medium">
                  <ShieldCheck className="size-3.5" />
                  Platform Admin
                </span>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Konteks Perusahaan Aktif (X-Company-Id)
                </span>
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
              </div>

              {activeCompany ? (
                <div className="rounded-lg border border-border bg-muted/40 p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Building2 className="size-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-sm">{activeCompany.companyName}</p>
                      <p className="text-xs text-muted-foreground">
                        Kode Pegawai: {activeCompany.employeeCode} · Status:{' '}
                        {activeCompany.subscriptionStatus}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    {activeCompany.roles.map((role) => (
                      <span
                        key={role}
                        className="text-xs px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground font-medium"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Akun Anda belum terhubung ke perusahaan mana pun.
                </p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
