import {
  ArrowRight,
  Building2,
  Check,
  Clock,
  Moon,
  ShieldCheck,
  Sun,
  Wallet
} from 'lucide-react';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useTheme } from '@/components/ThemeProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useI18n } from '@/lib/i18n';
import type { AppRoute } from '@/lib/router';

interface LandingPageProps {
  isAuthenticated: boolean;
  onNavigate: (to: AppRoute) => void;
}

export function LandingPage({ isAuthenticated, onNavigate }: LandingPageProps) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();

  const features = [
    { icon: Building2, title: t('landing.f1Title'), description: t('landing.f1Desc') },
    { icon: Clock, title: t('landing.f2Title'), description: t('landing.f2Desc') },
    { icon: ShieldCheck, title: t('landing.f3Title'), description: t('landing.f3Desc') },
    { icon: Wallet, title: t('landing.f4Title'), description: t('landing.f4Desc') }
  ];

  const pricingBullets = [
    t('landing.planBullet1'),
    t('landing.planBullet2'),
    t('landing.planBullet3'),
    t('landing.planBullet4')
  ];

  return (
    <div className="min-h-svh flex flex-col bg-background text-foreground">
      {/* Navbar */}
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5 font-semibold tracking-tight">
            <div className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-md text-sm font-bold">
              Q
            </div>
            <span>{t('common.appName')}</span>
            <Badge variant="secondary" className="text-[11px] font-medium">
              {t('common.webErp')}
            </Badge>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">
              {t('landing.navFeatures')}
            </a>
            <a href="#pricing" className="hover:text-foreground transition-colors">
              {t('landing.navPricing')}
            </a>
            <a href="#security" className="hover:text-foreground transition-colors">
              {t('landing.navSecurity')}
            </a>
          </nav>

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
            <Button
              type="button"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
            >
              <span>{isAuthenticated ? t('landing.ctaDashboard') : t('auth.signInButton')}</span>
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage:
                'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
              backgroundSize: '40px 40px'
            }}
          />
          <div className="relative mx-auto flex max-w-4xl flex-col items-center px-6 py-24 text-center md:py-32">
            <Badge variant="outline" className="mb-6 bg-background/80 backdrop-blur-xs">
              {t('landing.heroPill')}
            </Badge>
            <h1 className="text-4xl font-semibold tracking-tight leading-[1.1] md:text-6xl">
              {t('landing.heroTitle')}
            </h1>
            <p className="mt-6 max-w-2xl text-base text-muted-foreground leading-relaxed md:text-lg">
              {t('landing.heroDesc')}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button
                type="button"
                size="lg"
                className="gap-2"
                onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
              >
                <span>
                  {isAuthenticated ? t('landing.ctaDashboard') : t('landing.ctaPrimary')}
                </span>
                <ArrowRight className="size-4" />
              </Button>
              <Button type="button" variant="outline" size="lg" asChild>
                <a href="#pricing">{t('landing.ctaSecondary')}</a>
              </Button>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-20">
          <div className="max-w-xl space-y-2 mb-10">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              {t('landing.featuresTitle')}
            </h2>
            <p className="text-sm text-muted-foreground">{t('landing.featuresDesc')}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="bg-card/80">
                  <CardHeader className="space-y-3">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                      <Icon className="size-4" />
                    </div>
                    <CardTitle className="text-sm">{item.title}</CardTitle>
                    <CardDescription className="text-xs leading-relaxed">
                      {item.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="border-t border-border bg-muted/30">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <div className="text-center max-w-xl mx-auto space-y-2 mb-10">
              <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
                {t('landing.pricingTitle')}
              </h2>
              <p className="text-sm text-muted-foreground">{t('landing.pricingDesc')}</p>
            </div>

            <Card className="mx-auto max-w-lg">
              <CardHeader className="text-center pb-4">
                <Badge variant="secondary" className="w-fit mx-auto mb-2">
                  {t('landing.planName')}
                </Badge>
                <div className="flex items-baseline justify-center gap-1.5">
                  <span className="text-4xl font-semibold tracking-tight">
                    {t('landing.planPrice')}
                  </span>
                  <span className="text-sm text-muted-foreground">{t('landing.planUnit')}</span>
                </div>
                <CardDescription className="pt-1">{t('landing.planMin')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <ul className="space-y-2.5 text-sm">
                  {pricingBullets.map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <Check className="size-4 mt-0.5 shrink-0" />
                      <span className="text-xs text-muted-foreground leading-relaxed">{line}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  type="button"
                  className="w-full"
                  onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
                >
                  {isAuthenticated ? t('landing.ctaDashboard') : t('landing.ctaPrimary')}
                </Button>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Security */}
        <section id="security" className="border-t border-border">
          <div className="mx-auto max-w-4xl px-6 py-16 text-center space-y-3">
            <div className="mx-auto flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <ShieldCheck className="size-5" />
            </div>
            <h3 className="text-xl font-semibold tracking-tight">{t('landing.securityTitle')}</h3>
            <p className="text-sm text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              {t('landing.securityDesc')}
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-6 text-xs text-muted-foreground">
          <span>{t('landing.footerRights')}</span>
          <span>{t('auth.techFooter')}</span>
        </div>
      </footer>
    </div>
  );
}
