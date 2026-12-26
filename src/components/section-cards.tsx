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
    <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 sm:grid-cols-2 xl:grid-cols-4">
      <Card>
        <CardHeader>
          <CardDescription>{t('kpi.branches')}</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {overview.branches.length}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="gap-1">
              <Building2 className="size-3" />
              {t('common.live')}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
          <div className="font-medium text-foreground">
            {t('kpi.branchesFoot1', {
              count: overview.branches.filter((b) => b.isHeadquarters).length
            })}
          </div>
          <div>{t('kpi.branchesFoot2')}</div>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription>{t('kpi.employees')}</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {overview.employees.length}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="gap-1">
              <Mail className="size-3" />
              {pendingInvitations} {t('common.pending')}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
          <div className="font-medium text-foreground">
            {t('kpi.employeesFoot1', { count: activeSeats })}
          </div>
          <div>{t('kpi.employeesFoot2')}</div>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription>{t('kpi.roles')}</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {overview.roles.length}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="gap-1">
              <KeyRound className="size-3" />
              {t('kpi.permissionsBadge', { count: overview.permissionCatalog.length })}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
          <div className="font-medium text-foreground">
            {t('kpi.rolesFoot1', {
              count: overview.roles.filter((r) => !r.isSystem).length
            })}
          </div>
          <div>{t('kpi.rolesFoot2')}</div>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription>{t('kpi.billing')}</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {formatIdr(monthlyEstimate)}
          </CardTitle>
          <CardAction>
            <Badge variant="secondary" className="gap-1 uppercase text-[10px]">
              <Wallet className="size-3" />
              {overview.company.subscriptionStatus}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
          <div className="font-medium text-foreground">
            {t('kpi.billingFoot1', { seats: billedSeats })}
          </div>
          <div>{t('kpi.billingFoot2')}</div>
        </CardFooter>
      </Card>
    </div>
  );
}
