import { useState, type FormEvent } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Moon,
  Shield,
  Sun,
  Wallet
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { apiLogin, apiRegisterCompany, type SessionData } from '@/lib/api';

interface LoginPageProps {
  onAuthenticated: (session: SessionData) => void;
}

const highlights = [
  {
    icon: Building2,
    title: 'Multi-Cabang & Multi-Tenant',
    description: 'Satu akun dapat mengelola beberapa perusahaan dengan konteks X-Company-Id terisolasi.'
  },
  {
    icon: Clock,
    title: 'Kehadiran Fleksibel (P1)',
    description: 'Radius GPS multi-titik, foto selfie, opsional QR dinamis, IP WiFi, dan approval luar kantor.'
  },
  {
    icon: Shield,
    title: 'RBAC Granular & Audit Log',
    description: 'Role per perusahaan dengan override izin per pengguna dan admin platform terpisah.'
  },
  {
    icon: Wallet,
    title: 'Harga Transparan',
    description: 'Rp15.000 per pegawai/bulan (minimal 5 seat), siap integrasi invoice & Midtrans Snap.'
  }
];

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const { theme, toggleTheme } = useTheme();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login form state
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');

  // Register form state
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [companyName, setCompanyName] = useState('');

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    if (!navigator.onLine) {
      setError('Login memerlukan koneksi internet aktif.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const session = await apiLogin(identity, password);
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke Qubera.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    if (!navigator.onLine) {
      setError('Pendaftaran perusahaan memerlukan koneksi internet aktif.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const session = await apiRegisterCompany({
        name,
        username,
        email,
        password: regPassword,
        phone: phone.trim() || undefined,
        companyName
      });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mendaftarkan perusahaan.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-2 bg-background text-foreground">
      {/* Left column — official shadcn login-02 form panel */}
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-semibold tracking-tight">
            <div className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-md text-sm font-bold">
              Q
            </div>
            <span>Qubera</span>
            <Badge variant="secondary" className="text-[11px] font-medium">
              Web ERP
            </Badge>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
        </div>

        <div className="flex flex-1 items-center justify-center py-6">
          <div className="w-full max-w-sm">
            <Tabs
              value={tab}
              onValueChange={(v) => {
                setTab(v as 'login' | 'register');
                setError(null);
              }}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="login">Masuk</TabsTrigger>
                <TabsTrigger value="register">Daftar Perusahaan</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <Card>
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-xl tracking-tight">Masuk ke Qubera</CardTitle>
                    <CardDescription>
                      Gunakan username atau email Anda pada satu kolom identitas.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleLogin} className="grid gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="login-identity">Username atau Email</Label>
                        <Input
                          id="login-identity"
                          type="text"
                          autoComplete="username"
                          placeholder="nama@perusahaan.id atau username"
                          value={identity}
                          onChange={(e) => setIdentity(e.target.value)}
                          required
                        />
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor="login-password">Password</Label>
                        <Input
                          id="login-password"
                          type="password"
                          autoComplete="current-password"
                          placeholder="Masukkan password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                        />
                      </div>

                      {error && (
                        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                          {error}
                        </div>
                      )}

                      <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? 'Memverifikasi...' : 'Masuk'}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="register">
                <Card>
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-xl tracking-tight">Buat Workspace Baru</CardTitle>
                    <CardDescription>
                      Otomatis membuat cabang HQ dan 4 role standar (Owner, Admin, Manager, Employee).
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleRegister} className="grid gap-3">
                      <div className="grid gap-1.5">
                        <Label htmlFor="reg-company">Nama Perusahaan</Label>
                        <Input
                          id="reg-company"
                          placeholder="PT Maju Nusantara"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          required
                        />
                      </div>

                      <div className="grid gap-1.5">
                        <Label htmlFor="reg-name">Nama Lengkap Owner</Label>
                        <Input
                          id="reg-name"
                          placeholder="Nama lengkap"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="grid gap-1.5">
                          <Label htmlFor="reg-username">Username</Label>
                          <Input
                            id="reg-username"
                            placeholder="budi_hr"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                          />
                        </div>
                        <div className="grid gap-1.5">
                          <Label htmlFor="reg-phone">Telepon (opsional)</Label>
                          <Input
                            id="reg-phone"
                            placeholder="0812..."
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="grid gap-1.5">
                        <Label htmlFor="reg-email">Email Kerja</Label>
                        <Input
                          id="reg-email"
                          type="email"
                          placeholder="owner@perusahaan.id"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>

                      <div className="grid gap-1.5">
                        <Label htmlFor="reg-password">Password (min. 8 karakter)</Label>
                        <Input
                          id="reg-password"
                          type="password"
                          minLength={8}
                          placeholder="Minimal 8 karakter"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          required
                        />
                      </div>

                      {error && (
                        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                          {error}
                        </div>
                      )}

                      <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? 'Mendaftarkan...' : 'Daftar & Masuk'}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <p className="mt-6 text-center text-xs text-muted-foreground">
              Mode offline hanya untuk melihat data yang pernah dimuat. Cache dibersihkan saat logout.
            </p>
          </div>
        </div>
      </div>

      {/* Right column — login-02 monochrome architectural showcase panel */}
      <div className="relative hidden lg:flex flex-col justify-between border-l border-border bg-muted/40 p-10">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
            backgroundSize: '36px 36px'
          }}
        />

        <div className="relative z-10 flex items-center gap-2">
          <Badge variant="outline" className="bg-background/70 backdrop-blur-xs">
            HR · Kehadiran · Penggajian
          </Badge>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="space-y-3">
            <h2 className="text-3xl font-semibold tracking-tight leading-tight">
              Operasional SDM multi-cabang dalam satu workspace.
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Dirancang untuk perusahaan Indonesia dari satu hingga banyak cabang dengan
              isolasi data antar tenant, kontrol akses granular, dan siap skala ke penggajian.
            </p>
          </div>

          <div className="grid gap-4">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-lg border border-border bg-card/80 p-3.5 backdrop-blur-xs"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
                    <Icon className="size-4" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium leading-none">{item.title}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2 className="size-3.5 text-foreground" />
          <span>Bun · Hono · Drizzle ORM · PostgreSQL · shadcn/ui (Vercel Theme)</span>
        </div>
      </div>
    </div>
  );
}

