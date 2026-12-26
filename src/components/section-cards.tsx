import { Building2, KeyRound, Mail, Wallet } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { formatIdr, type TenantOverviewData } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface SectionCardsProps {
  overview: TenantOverviewData;
}

export function SectionCards({ overview }: SectionCardsProps) {
  const { t } = useI18n();
  const activeSeats = overview.employees.filter((e) => e.countsForBilling).length;
  const billedSeats = Math.max(5, activeSeats);
  const monthlyEstimate = billedSeats * 15000;
  const pendingInvitations = overview.invitations.filter((i) => i.status === 'pending').length;

  return (
    <div className="grid grid-cols-2 gap-2.5 px-4 sm:gap-4 lg:px-6 xl:grid-cols-4">
      <Card className="gap-1.5 py-3 sm:gap-3 sm:py-4">
        <CardHeader className="flex flex-col gap-0.5 px-3 sm:grid sm:px-5 sm:gap-1">
          <CardDescription className="truncate text-[11px] sm:text-xs">
            {t('kpi.branches')}
          </CardDescription>
          <CardTitle className="text-lg sm:text-2xl font-semibold tabular-nums leading-tight">
            {overview.branches.length}
          </CardTitle>
          <CardAction className="hidden sm:block">
            <Badge variant="outline" className="gap-1 text-[10px]">
              <Building2 className="size-3" />
              {t('common.live')}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-0.5 px-3 sm:px-5 text-[11px] sm:text-xs text-muted-foreground">
          <div className="w-full truncate font-medium text-foreground">
            {t('kpi.branchesFoot1', {
              count: overview.branches.filter((b) => b.isHeadquarters).length
            })}
          </div>
          <div className="hidden w-full truncate sm:block">{t('kpi.branchesFoot2')}</div>
        </CardFooter>
      </Card>

      <Card className="gap-1.5 py-3 sm:gap-3 sm:py-4">
        <CardHeader className="flex flex-col gap-0.5 px-3 sm:grid sm:px-5 sm:gap-1">
          <CardDescription className="truncate text-[11px] sm:text-xs">
            {t('kpi.employees')}
          </CardDescription>
          <CardTitle className="text-lg sm:text-2xl font-semibold tabular-nums leading-tight">
            {overview.employees.length}
          </CardTitle>
          <CardAction className="hidden sm:block">
            <Badge variant="outline" className="gap-1 text-[10px]">
              <Mail className="size-3" />
              {pendingInvitations} {t('common.pending')}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-0.5 px-3 sm:px-5 text-[11px] sm:text-xs text-muted-foreground">
          <div className="w-full truncate font-medium text-foreground">
            {t('kpi.employeesFoot1', { count: activeSeats })}
          </div>
          <div className="hidden w-full truncate sm:block">{t('kpi.employeesFoot2')}</div>
        </CardFooter>
      </Card>

      <Card className="gap-1.5 py-3 sm:gap-3 sm:py-4">
        <CardHeader className="flex flex-col gap-0.5 px-3 sm:grid sm:px-5 sm:gap-1">
          <CardDescription className="truncate text-[11px] sm:text-xs">
            {t('kpi.roles')}
          </CardDescription>
          <CardTitle className="text-lg sm:text-2xl font-semibold tabular-nums leading-tight">
            {overview.roles.length}
          </CardTitle>
          <CardAction className="hidden sm:block">
            <Badge variant="outline" className="gap-1 text-[10px]">
              <KeyRound className="size-3" />
              {t('kpi.permissionsBadge', { count: overview.permissionCatalog.length })}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-0.5 px-3 sm:px-5 text-[11px] sm:text-xs text-muted-foreground">
          <div className="w-full truncate font-medium text-foreground">
            {t('kpi.rolesFoot1', {
              count: overview.roles.filter((r) => !r.isSystem).length
            })}
          </div>
          <div className="hidden w-full truncate sm:block">{t('kpi.rolesFoot2')}</div>
        </CardFooter>
      </Card>

      <Card className="gap-1.5 py-3 sm:gap-3 sm:py-4">
        <CardHeader className="flex flex-col gap-0.5 px-3 sm:grid sm:px-5 sm:gap-1">
          <CardDescription className="truncate text-[11px] sm:text-xs">
            {t('kpi.billing')}
          </CardDescription>
          <CardTitle className="text-lg sm:text-2xl font-semibold tabular-nums leading-tight whitespace-nowrap">
            {formatIdr(monthlyEstimate)}
          </CardTitle>
          <CardAction className="hidden sm:block">
            <Badge variant="secondary" className="gap-1 uppercase text-[10px]">
              <Wallet className="size-3" />
              {overview.company.subscriptionStatus}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-0.5 px-3 sm:px-5 text-[11px] sm:text-xs text-muted-foreground">
          <div className="w-full truncate font-medium text-foreground">
            {t('kpi.billingFoot1', { seats: billedSeats })}
          </div>
          <div className="hidden w-full truncate sm:block">{t('kpi.billingFoot2')}</div>
        </CardFooter>
      </Card>
    </div>
  );
}
