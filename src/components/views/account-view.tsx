import { BadgeCheck, Languages, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { SessionData } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface AccountViewProps {
  session: SessionData;
}

export function AccountView({ session }: AccountViewProps) {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale, t } = useI18n();

  return (
    <div className="flex flex-col gap-5 p-4 lg:p-6 max-w-3xl">
      <div className="space-y-0.5">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <BadgeCheck className="size-4" />
          {t('account.title')}
        </h2>
        <p className="text-xs text-muted-foreground">{t('account.desc')}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t('account.profileTitle')}</CardTitle>
          <CardDescription>{t('account.profileDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg border border-border p-3">
            <p className="text-muted-foreground">{t('account.fullName')}</p>
            <p className="font-medium mt-0.5">{session.user.name}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-muted-foreground">{t('account.username')}</p>
            <p className="font-mono font-medium mt-0.5">@{session.user.username}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-muted-foreground">{t('account.email')}</p>
            <p className="font-medium mt-0.5">{session.user.email}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-muted-foreground">{t('account.phone')}</p>
            <p className="font-medium mt-0.5">{session.user.phone ?? t('common.notFilled')}</p>
          </div>
          <div className="rounded-lg border border-border p-3 sm:col-span-2 flex items-center justify-between">
            <div>
              <p className="text-muted-foreground">{t('account.platformAccess')}</p>
              <p className="font-medium mt-0.5">
                {session.user.isPlatformAdmin ? t('account.yes') : t('account.no')}
              </p>
            </div>
            {session.user.isPlatformAdmin && (
              <Badge variant="default" className="gap-1 text-[10px]">
                <ShieldCheck className="size-3" />
                {t('nav.platformAdmin')}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t('account.activeMemberships')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {session.companies.map((c) => (
            <div
              key={c.companyId}
              className="rounded-lg border border-border p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div>
                <p className="font-medium">{c.companyName}</p>
                <p className="text-muted-foreground font-mono">
                  {c.employeeCode} · {c.subscriptionStatus}
                </p>
              </div>
              <div className="flex gap-1.5">
                {c.roles.map((role) => (
                  <Badge key={role} variant="secondary" className="text-[11px]">
                    {role}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t('account.prefsTitle')}</CardTitle>
          <CardDescription>{t('account.prefsDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <div className="flex items-center gap-1.5 rounded-lg border border-border p-1">
            <Languages className="size-3.5 ml-2 text-muted-foreground" />
            <Button
              type="button"
              size="sm"
              variant={locale === 'en' ? 'default' : 'ghost'}
              className="h-7 px-2.5 text-xs"
              onClick={() => setLocale('en')}
            >
              EN
            </Button>
            <Button
              type="button"
              size="sm"
              variant={locale === 'id' ? 'default' : 'ghost'}
              className="h-7 px-2.5 text-xs"
              onClick={() => setLocale('id')}
            >
              ID
            </Button>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={toggleTheme} className="h-9 gap-2 text-xs">
            {theme === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            <span>{theme === 'dark' ? t('common.lightMode') : t('common.darkMode')}</span>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">{t('account.securityTitle')}</CardTitle>
          <CardDescription>{t('account.securityNote')}</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
