import {
  Bell,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Megaphone,
  Settings,
  Wallet
} from 'lucide-react';
import type { NavSection } from '@/components/app-sidebar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatIdr, type TenantOverviewData } from '@/lib/api';
import { useI18n, type TranslationKey } from '@/lib/i18n';

interface RoadmapViewProps {
  section: Extract<
    NavSection,
    'attendance' | 'payroll' | 'billing' | 'inbox' | 'announcements' | 'settings'
  >;
  overview: TenantOverviewData;
}

const config: Record<
  Exclude<RoadmapViewProps['section'], 'billing'>,
  {
    icon: typeof CalendarClock;
    badgeKey: TranslationKey;
    titleKey: TranslationKey;
    descKey: TranslationKey;
    itemKeys: TranslationKey[];
  }
> = {
  attendance: {
    icon: CalendarClock,
    badgeKey: 'roadmap.p1Badge',
    titleKey: 'roadmap.attendanceTitle',
    descKey: 'roadmap.attendanceDesc',
    itemKeys: [
      'roadmap.attendanceItem1',
      'roadmap.attendanceItem2',
      'roadmap.attendanceItem3',
      'roadmap.attendanceItem4'
    ]
  },
  payroll: {
    icon: Wallet,
    badgeKey: 'roadmap.p2Badge',
    titleKey: 'roadmap.payrollTitle',
    descKey: 'roadmap.payrollDesc',
    itemKeys: [
      'roadmap.payrollItem1',
      'roadmap.payrollItem2',
      'roadmap.payrollItem3',
      'roadmap.payrollItem4'
    ]
  },
  inbox: {
    icon: Bell,
    badgeKey: 'roadmap.p1Badge',
    titleKey: 'roadmap.inboxTitle',
    descKey: 'roadmap.inboxDesc',
    itemKeys: ['roadmap.inboxItem1', 'roadmap.inboxItem2']
  },
  announcements: {
    icon: Megaphone,
    badgeKey: 'roadmap.p1Badge',
    titleKey: 'roadmap.announcementsTitle',
    descKey: 'roadmap.announcementsDesc',
    itemKeys: ['roadmap.announcementsItem1', 'roadmap.announcementsItem2']
  },
  settings: {
    icon: Settings,
    badgeKey: 'roadmap.p0Badge',
    titleKey: 'roadmap.settingsTitle',
    descKey: 'roadmap.settingsDesc',
    itemKeys: ['roadmap.settingsItem1', 'roadmap.settingsItem2', 'roadmap.settingsItem3']
  }
};

export function RoadmapView({ section, overview }: RoadmapViewProps) {
  const { t } = useI18n();

  if (section === 'billing') {
    const activeSeats = overview.employees.filter((e) => e.countsForBilling).length;
    const billedSeats = Math.max(5, activeSeats);
    const total = billedSeats * 15000;

    return (
      <div className="grid w-full min-w-0 gap-5 p-4 lg:p-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="size-4" />
                {t('billing.title')}
              </CardTitle>
              <Badge variant="secondary" className="uppercase text-[10px]">
                {overview.company.subscriptionStatus}
              </Badge>
            </div>
            <CardDescription>{t('billing.desc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="rounded-lg border border-border p-3.5">
                <p className="text-xs text-muted-foreground">{t('billing.billableStaff')}</p>
                <p className="text-2xl font-semibold tabular-nums mt-1">{activeSeats}</p>
              </div>
              <div className="rounded-lg border border-border p-3.5">
                <p className="text-xs text-muted-foreground">{t('billing.billedSeats')}</p>
                <p className="text-2xl font-semibold tabular-nums mt-1">{billedSeats}</p>
              </div>
              <div className="rounded-lg border border-border p-3.5">
                <p className="text-xs text-muted-foreground">{t('billing.estTotal')}</p>
                <p className="text-2xl font-semibold tabular-nums mt-1">{formatIdr(total)}</p>
              </div>
            </div>
            <div className="rounded-lg bg-muted/50 border border-border p-3.5 text-xs text-muted-foreground space-y-1">
              <p className="font-medium text-foreground">{t('billing.midtransTitle')}</p>
              <p>{t('billing.midtrans1')}</p>
              <p>{t('billing.midtrans2')}</p>
              <p>{t('billing.midtrans3')}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const meta = config[section];
  const Icon = meta.icon;

  return (
    <div className="w-full min-w-0 p-4 lg:p-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Icon className="size-4" />
              {t(meta.titleKey)}
            </CardTitle>
            <Badge variant="outline">{t(meta.badgeKey)}</Badge>
          </div>
          <CardDescription>{t(meta.descKey)}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {section === 'settings' && (
            <div className="grid sm:grid-cols-2 gap-3 pb-2">
              <div className="rounded-lg border border-border p-3 text-xs">
                <p className="text-muted-foreground">{t('roadmap.settingsCompany')}</p>
                <p className="font-medium mt-0.5">{overview.company.name}</p>
              </div>
              <div className="rounded-lg border border-border p-3 text-xs">
                <p className="text-muted-foreground">{t('roadmap.settingsSlug')}</p>
                <p className="font-mono font-medium mt-0.5">{overview.company.slug}</p>
              </div>
            </div>
          )}
          <div className="space-y-2">
            {meta.itemKeys.map((key) => (
              <div
                key={key}
                className="flex items-start gap-2.5 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs"
              >
                <CheckCircle2 className="size-3.5 mt-0.5 shrink-0 text-muted-foreground" />
                <span>{t(key)}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
