import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Wallet
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  apiFetchPlatformOverview,
  formatIdr,
  type PlatformOverviewData
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface AdminOverviewViewProps {
  token: string;
  refreshKey?: number;
  onOpenClients: () => void;
  onOpenInvoices: () => void;
}

export function AdminOverviewView({
  token,
  refreshKey = 0,
  onOpenClients,
  onOpenInvoices
}: AdminOverviewViewProps) {
  const { locale, t } = useI18n();
  const [data, setData] = useState<PlatformOverviewData | null>(null);
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetchPlatformOverview(token);
      setData(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load admin overview');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshKey]);

  const kpis = data?.kpis;

  const formatDate = (value: string | null) => {
    if (!value) return t('sub.unlimited');
    return new Date(value).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 p-4 lg:p-6">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t('admin.kpiTotalClients')}</span>
            <Building2 className="size-3.5" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {kpis ? kpis.totalClients : loading ? '…' : 0}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {kpis ? `${kpis.activeClients} ${t('sub.status_active')} · ${kpis.trialClients} ${t('sub.status_trial')}` : '—'}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t('admin.kpiActiveClients')}</span>
            <CheckCircle2 className="size-3.5" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {kpis ? kpis.activeClients : loading ? '…' : 0}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {kpis ? `${kpis.expiredClients} ${t('sub.status_expired')} · ${kpis.archivedClients} ${t('sub.status_archived')}` : '—'}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t('admin.kpiEstMrr')}</span>
            <Wallet className="size-3.5" />
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-semibold tabular-nums">
            {kpis ? formatIdr(kpis.estimatedMrrIdr) : loading ? '…' : formatIdr(0)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {t('admin.kpiActiveClients')}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t('admin.kpiUnpaidInvoices')}</span>
            <FileText className="size-3.5" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {kpis ? kpis.unpaidInvoicesCount : loading ? '…' : 0}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
            {kpis ? formatIdr(kpis.unpaidTotalIdr) : formatIdr(0)}
          </p>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
            <div className="space-y-1">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="size-4" />
                {t('admin.expiringTrialsTitle')}
              </CardTitle>
              <CardDescription>{t('admin.expiringTrialsDesc')}</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={onOpenClients}>
              {t('personal.viewAll')}
            </Button>
          </CardHeader>
          <CardContent>
            {data?.expiringTrials && data.expiringTrials.length > 0 ? (
              <div className="space-y-2">
                {data.expiringTrials.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{c.name}</p>
                      <p className="text-[11px] text-muted-foreground">{c.slug}</p>
                    </div>
                    <Badge variant="outline" className="shrink-0 gap-1 text-[11px]">
                      <AlertTriangle className="size-3" />
                      {formatDate(c.trialEndsAt)}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-xs text-muted-foreground">
                {t('admin.expiringTrialsEmpty')}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
            <div className="space-y-1">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="size-4" />
                {t('admin.unpaidListTitle')}
              </CardTitle>
              <CardDescription>{t('admin.unpaidListDesc')}</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={onOpenInvoices}>
              {t('personal.viewAll')}
            </Button>
          </CardHeader>
          <CardContent>
            {data?.unpaidInvoices && data.unpaidInvoices.length > 0 ? (
              <div className="space-y-2">
                {data.unpaidInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{inv.companyName}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {inv.invoiceNumber} · {t('admin.colDue')}: {formatDate(inv.dueAt)}
                      </p>
                    </div>
                    <span className="shrink-0 font-medium tabular-nums">
                      {formatIdr(inv.amountIdr)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-xs text-muted-foreground">
                {t('admin.unpaidListEmpty')}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
