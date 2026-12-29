import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Moon,
  Shield,
  Sun,
  Wallet
} from 'lucide-react';
import { ThreeField } from '@/components/landing/three-field';
import { LanguageSwitcher } from '@/components/language-switcher';
import { QuberaLogo } from '@/components/qubera-logo';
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
import { apiLogin, type SessionData } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface LoginPageProps {
  demoMode?: boolean;
  onAuthenticated: (session: SessionData) => void;
  onBackHome: () => void;
}

const DEMO_EMAIL = import.meta.env.VITE_DEMO_EMAIL || 'john.doe@qubera.demo';
const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD || '';

export function LoginPage({ demoMode = false, onAuthenticated, onBackHome }: LoginPageProps) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [identity, setIdentity] = useState(() => (demoMode ? DEMO_EMAIL : ''));
  const [password, setPassword] = useState(() => (demoMode ? DEMO_PASSWORD : ''));

  useEffect(() => {
    if (demoMode) {
      setIdentity(DEMO_EMAIL);
      setPassword(DEMO_PASSWORD);
    }
  }, [demoMode]);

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

  return (
    <div className="grid min-h-svh lg:grid-cols-[7fr_3fr] bg-background text-foreground">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-2.5 font-semibold tracking-tight cursor-pointer"
          >
            <div className="bg-primary flex size-7 items-center justify-center rounded-md p-1">
              <QuberaLogo inverted className="size-full" />
            </div>
            <span>{t('common.appName')}</span>
            <Badge variant="secondary" className="text-[11px] font-medium">
              {t('common.webErp')}
            </Badge>
          </button>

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
          <div className="w-full max-w-sm space-y-4">
            <Card>
              <CardHeader className="space-y-1">
                <CardTitle className="text-xl tracking-tight">{t('auth.loginTitle')}</CardTitle>
                <CardDescription>{t('auth.loginDesc')}</CardDescription>
              </CardHeader>
              <CardContent>
                {demoMode && (
                  <div className="mb-4 rounded-md border border-border bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                    {t('auth.demoPrefilled')}
                  </div>
                )}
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

            <div className="flex items-center justify-center">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5 text-xs text-muted-foreground"
                onClick={onBackHome}
              >
                <ArrowLeft className="size-3.5" />
                <span>{t('auth.backHome')}</span>
              </Button>
            </div>

            <p className="text-center text-xs text-muted-foreground">
              {t('auth.offlineNotice')}
            </p>
          </div>
        </div>
      </div>

      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden border-l border-border bg-muted/30 p-7 xl:p-8">
        <ThreeField
          theme={theme}
          variant="hero"
          className="absolute inset-0 h-full w-full opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/50 via-background/15 to-background/60"
        />

        <div className="relative z-10 flex items-center gap-2">
          <Badge variant="outline" className="bg-background/85 text-[11px]">
            {t('auth.heroBadge')}
          </Badge>
        </div>

        <div className="relative z-10 space-y-5">
          <div className="space-y-2.5">
            <h2 className="text-2xl font-semibold tracking-tight leading-tight">
              {t('auth.heroTitle')}
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">{t('auth.heroDesc')}</p>
          </div>

          <div className="grid gap-2.5">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-2.5 rounded-lg border border-border/80 bg-card/85 p-3"
                >
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
                    <Icon className="size-3.5" />
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-medium leading-snug">{item.title}</p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-[11px] text-muted-foreground">
          <CheckCircle2 className="size-3.5 text-foreground" />
          <span>{t('auth.techFooter')}</span>
        </div>
      </div>
    </div>
  );
}
