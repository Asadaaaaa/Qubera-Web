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
import { LanguageSwitcher } from '@/components/language-switcher';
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
import { useI18n } from '@/lib/i18n';

interface LoginPageProps {
  onAuthenticated: (session: SessionData) => void;
}

export function LoginPage({ onAuthenticated }: LoginPageProps) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [companyName, setCompanyName] = useState('');

  const highlights = [
    { icon: Building2, title: t('auth.hl1Title'), description: t('auth.hl1Desc') },
    { icon: Clock, title: t('auth.hl2Title'), description: t('auth.hl2Desc') },
    { icon: Shield, title: t('auth.hl3Title'), description: t('auth.hl3Desc') },
    { icon: Wallet, title: t('auth.hl4Title'), description: t('auth.hl4Desc') }
  ];

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    if (!navigator.onLine) {
      setError(t('auth.loginOfflineError'));
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const session = await apiLogin(identity, password);
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth.loginError'));
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    if (!navigator.onLine) {
      setError(t('auth.registerOfflineError'));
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
      setError(err instanceof Error ? err.message : t('auth.registerError'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-2 bg-background text-foreground">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-semibold tracking-tight">
            <div className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-md text-sm font-bold">
              Q
            </div>
            <span>{t('common.appName')}</span>
            <Badge variant="secondary" className="text-[11px] font-medium">
              {t('common.webErp')}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8"
              onClick={toggleTheme}
              aria-label={t('common.toggleTheme')}
            >
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </div>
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
                <TabsTrigger value="login">{t('auth.tabLogin')}</TabsTrigger>
                <TabsTrigger value="register">{t('auth.tabRegister')}</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <Card>
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-xl tracking-tight">
                      {t('auth.loginTitle')}
                    </CardTitle>
                    <CardDescription>{t('auth.loginDesc')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleLogin} className="grid gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="login-identity">{t('auth.identityLabel')}</Label>
                        <Input
                          id="login-identity"
                          type="text"
                          autoComplete="username"
                          placeholder={t('auth.identityPlaceholder')}
                          value={identity}
                          onChange={(e) => setIdentity(e.target.value)}
                          required
                        />
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor="login-password">{t('auth.passwordLabel')}</Label>
                        <Input
                          id="login-password"
                          type="password"
                          autoComplete="current-password"
                          placeholder={t('auth.passwordPlaceholder')}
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
                        {loading ? t('auth.verifying') : t('auth.signInButton')}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="register">
                <Card>
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-xl tracking-tight">
                      {t('auth.registerTitle')}
                    </CardTitle>
                    <CardDescription>{t('auth.registerDesc')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleRegister} className="grid gap-3">
                      <div className="grid gap-1.5">
                        <Label htmlFor="reg-company">{t('auth.companyNameLabel')}</Label>
                        <Input
                          id="reg-company"
                          placeholder={t('auth.companyNamePlaceholder')}
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          required
                        />
                      </div>

                      <div className="grid gap-1.5">
                        <Label htmlFor="reg-name">{t('auth.ownerNameLabel')}</Label>
                        <Input
                          id="reg-name"
                          placeholder={t('auth.ownerNamePlaceholder')}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="grid gap-1.5">
                          <Label htmlFor="reg-username">{t('auth.usernameLabel')}</Label>
                          <Input
                            id="reg-username"
                            placeholder={t('auth.usernamePlaceholder')}
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                          />
                        </div>
                        <div className="grid gap-1.5">
                          <Label htmlFor="reg-phone">{t('auth.phoneLabel')}</Label>
                          <Input
                            id="reg-phone"
                            placeholder={t('auth.phonePlaceholder')}
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="grid gap-1.5">
                        <Label htmlFor="reg-email">{t('auth.workEmailLabel')}</Label>
                        <Input
                          id="reg-email"
                          type="email"
                          placeholder={t('auth.workEmailPlaceholder')}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>

                      <div className="grid gap-1.5">
                        <Label htmlFor="reg-password">{t('auth.passwordMinLabel')}</Label>
                        <Input
                          id="reg-password"
                          type="password"
                          minLength={8}
                          placeholder={t('auth.passwordMinPlaceholder')}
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
                        {loading ? t('auth.registering') : t('auth.registerButton')}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <p className="mt-6 text-center text-xs text-muted-foreground">
              {t('auth.offlineNotice')}
            </p>
          </div>
        </div>
      </div>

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
            {t('auth.heroBadge')}
          </Badge>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="space-y-3">
            <h2 className="text-3xl font-semibold tracking-tight leading-tight">
              {t('auth.heroTitle')}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{t('auth.heroDesc')}</p>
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
          <span>{t('auth.techFooter')}</span>
        </div>
      </div>
    </div>
  );
}
