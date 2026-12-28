import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Archive,
  Building2,
  CalendarClock,
  CheckCircle2,
  Eye,
  FileText,
  Plus,
  RotateCcw,
  XCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  createDataTableColumnHelper,
  DataTable,
  DataTableColumnHeader,
  DataTableRowActions,
  type DataTableColumnDef
} from '@/components/ui/data-table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  apiActivatePlatformCompany,
  apiArchivePlatformCompany,
  apiCreatePlatformInvoice,
  apiExpirePlatformCompany,
  apiFetchPlatformCompanies,
  apiRestorePlatformCompany,
  apiSetCompanyTrial,
  formatIdr,
  type PlatformCompanyItem
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { AddClientDialog } from './add-client-dialog';
import { ClientDetailDialog } from './client-detail-dialog';

interface AdminClientsViewProps {
  token: string;
  refreshKey?: number;
}

const col = createDataTableColumnHelper<PlatformCompanyItem>();

function defaultPeriodDates() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const start = new Date(y, m, 1).toISOString().slice(0, 10);
  const end = new Date(y, m + 1, 0).toISOString().slice(0, 10);
  return { start, end };
}

export function AdminClientsView({ token, refreshKey = 0 }: AdminClientsViewProps) {
  const { locale, t } = useI18n();
  const [clients, setClients] = useState<PlatformCompanyItem[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [detailClient, setDetailClient] = useState<PlatformCompanyItem | null>(null);
  const [trialTarget, setTrialTarget] = useState<PlatformCompanyItem | null>(null);
  const [trialDays, setTrialDays] = useState('14');
  const [trialNoExpiry, setTrialNoExpiry] = useState(false);
  const [activateTarget, setActivateTarget] = useState<PlatformCompanyItem | null>(null);
  const [periodEndDate, setPeriodEndDate] = useState('');
  const [invoiceTarget, setInvoiceTarget] = useState<PlatformCompanyItem | null>(null);
  const [invStart, setInvStart] = useState(defaultPeriodDates().start);
  const [invEnd, setInvEnd] = useState(defaultPeriodDates().end);
  const [invAmountOverride, setInvAmountOverride] = useState('');
  const [invNotes, setInvNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const list = await apiFetchPlatformCompanies(token);
      setClients(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load clients');
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshKey]);

  const formatDate = (value: string | null) => {
    if (!value) return t('sub.unlimited');
    return new Date(value).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  async function handleSetTrial(e: FormEvent) {
    e.preventDefault();
    if (!trialTarget) return;
    setBusy(true);
    try {
      await apiSetCompanyTrial(token, trialTarget.id, {
        days: trialNoExpiry ? null : Math.max(1, Number(trialDays) || 14)
      });
      toast.success(t('admin.trialSetToast'));
      setTrialTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to set trial');
    } finally {
      setBusy(false);
    }
  }

  async function handleActivate(e: FormEvent) {
    e.preventDefault();
    if (!activateTarget) return;
    setBusy(true);
    try {
      await apiActivatePlatformCompany(token, activateTarget.id, {
        periodEnd: periodEndDate ? new Date(`${periodEndDate}T23:59:59Z`).toISOString() : undefined
      });
      toast.success(t('admin.activatedToast'));
      setActivateTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to activate client');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateInvoice(e: FormEvent) {
    e.preventDefault();
    if (!invoiceTarget) return;
    setBusy(true);
    try {
      const overrideVal =
        invAmountOverride.trim() === '' ? null : Math.max(0, Number(invAmountOverride));
      const inv = await apiCreatePlatformInvoice(token, invoiceTarget.id, {
        periodStart: invStart,
        periodEnd: invEnd,
        amountOverride: overrideVal,
        notes: invNotes.trim() || null
      });
      toast.success(t('admin.invoiceCreatedToast', { number: inv.invoiceNumber }));
      setInvoiceTarget(null);
      setInvAmountOverride('');
      setInvNotes('');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to generate invoice');
    } finally {
      setBusy(false);
    }
  }

  const columns = useMemo<Array<DataTableColumnDef<PlatformCompanyItem>>>(
    () => [
      col.accessor((r) => `${r.name} ${r.slug}`, {
        id: 'client',
        meta: { label: t('admin.colClient') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('admin.colClient')} />
        ),
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="truncate font-medium text-sm">{row.original.name}</div>
            <div className="font-mono text-[11px] text-muted-foreground">{row.original.slug}</div>
          </div>
        )
      }),
      col.accessor('effectiveStatus', {
        id: 'status',
        filterFn: 'multiValue',
        meta: { label: t('common.status') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.status')} />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="text-[11px]">
            {t(`sub.status_${row.original.effectiveStatus}`)}
          </Badge>
        )
      }),
      col.accessor('planType', {
        id: 'plan',
        filterFn: 'multiValue',
        meta: { label: t('admin.colPlan'), className: 'text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('admin.colPlan')} />
        ),
        cell: ({ row }) => t(`sub.plan_${row.original.planType}`)
      }),
      col.accessor('priceIdr', {
        id: 'price',
        meta: { label: t('admin.colPrice'), className: 'text-xs tabular-nums' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('admin.colPrice')} />
        ),
        cell: ({ row }) => formatIdr(row.original.priceIdr)
      }),
      col.accessor('activeSeats', {
        id: 'seats',
        meta: { label: t('admin.colSeats'), className: 'text-xs tabular-nums' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('admin.colSeats')} />
        ),
        cell: (info) => info.getValue()
      }),
      col.accessor(
        (r) => (r.effectiveStatus === 'trial' ? r.trialEndsAt : r.currentPeriodEnd) ?? '',
        {
          id: 'endsAt',
          meta: { label: t('admin.colEndsAt'), className: 'text-xs text-muted-foreground' },
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title={t('admin.colEndsAt')} />
          ),
          cell: ({ row }) =>
            formatDate(
              row.original.effectiveStatus === 'trial'
                ? row.original.trialEndsAt
                : row.original.currentPeriodEnd
            )
        }
      ),
      col.accessor((r) => r.unpaidAmountIdr ?? 0, {
        id: 'unpaid',
        meta: { label: t('admin.colUnpaid'), className: 'text-xs tabular-nums' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('admin.colUnpaid')} />
        ),
        cell: ({ row }) =>
          (row.original.unpaidInvoicesCount ?? 0) > 0
            ? formatIdr(row.original.unpaidAmountIdr ?? 0)
            : '—'
      }),
      col.display({
        id: 'actions',
        enableHiding: false,
        meta: { label: t('common.actions'), headerClassName: 'text-right w-[68px]', className: 'text-right' },
        header: () => <span>{t('common.actions')}</span>,
        cell: ({ row }) => {
          const item = row.original;
          const isArchived = item.effectiveStatus === 'archived';
          return (
            <DataTableRowActions
              actions={[
                {
                  id: 'details',
                  label: t('admin.actionDetails'),
                  icon: <Eye className="size-3.5" />,
                  onSelect: () => setDetailClient(item)
                },
                {
                  id: 'trial',
                  label: t('admin.actionSetTrial'),
                  icon: <CalendarClock className="size-3.5" />,
                  onSelect: () => {
                    setTrialDays('14');
                    setTrialNoExpiry(false);
                    setTrialTarget(item);
                  }
                },
                {
                  id: 'activate',
                  label: t('admin.actionActivate'),
                  icon: <CheckCircle2 className="size-3.5" />,
                  onSelect: () => {
                    const d = new Date();
                    if (item.planType === 'yearly') d.setFullYear(d.getFullYear() + 1);
                    else d.setMonth(d.getMonth() + 1);
                    setPeriodEndDate(d.toISOString().slice(0, 10));
                    setActivateTarget(item);
                  }
                },
                {
                  id: 'expire',
                  label: t('admin.actionExpire'),
                  icon: <XCircle className="size-3.5" />,
                  onSelect: () => {
                    void apiExpirePlatformCompany(token, item.id)
                      .then(async () => {
                        toast.success(t('admin.expiredToast'));
                        await loadData();
                      })
                      .catch((err) => toast.error(err instanceof Error ? err.message : 'Error'));
                  }
                },
                {
                  id: 'invoice',
                  label: t('admin.actionInvoice'),
                  icon: <FileText className="size-3.5" />,
                  onSelect: () => setInvoiceTarget(item)
                },
                isArchived
                  ? {
                      id: 'restore',
                      label: t('admin.actionRestore'),
                      icon: <RotateCcw className="size-3.5" />,
                      separatorBefore: true,
                      onSelect: () => {
                        void apiRestorePlatformCompany(token, item.id)
                          .then(async () => {
                            toast.success(t('admin.restoredToast'));
                            await loadData();
                          })
                          .catch((err) => toast.error(err instanceof Error ? err.message : 'Error'));
                      }
                    }
                  : {
                      id: 'archive',
                      label: t('admin.actionArchive'),
                      icon: <Archive className="size-3.5" />,
                      destructive: true,
                      separatorBefore: true,
                      onSelect: () => {
                        void apiArchivePlatformCompany(token, item.id)
                          .then(async () => {
                            toast.success(t('admin.archivedToast'));
                            await loadData();
                          })
                          .catch((err) => toast.error(err instanceof Error ? err.message : 'Error'));
                      }
                    }
              ]}
            />
          );
        }
      })
    ],
    [locale, loadData, t, token]
  );

  const filters = useMemo(
    () => [
      {
        id: 'status',
        label: t('common.status'),
        options: (['trial', 'active', 'expired', 'archived'] as const).map((s) => ({
          value: s,
          label: t(`sub.status_${s}`)
        }))
      },
      {
        id: 'plan',
        label: t('admin.colPlan'),
        options: (['per_seat', 'monthly', 'yearly'] as const).map((p) => ({
          value: p,
          label: t(`sub.plan_${p}`)
        }))
      }
    ],
    [t]
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 p-4 lg:p-6">
      <Card>
        <CardHeader className="space-y-1">
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="size-4" />
            {t('admin.clientsTitle')}
          </CardTitle>
          <CardDescription>{t('admin.clientsDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={clients}
            getRowId={(r) => r.id}
            onRowClick={(r) => setDetailClient(r)}
            filters={filters}
            actionBar={
              <Button size="sm" className="h-8 text-xs" onClick={() => setAddOpen(true)}>
                <Plus className="mr-1.5 size-3.5" />
                {t('admin.addClientBtn')}
              </Button>
            }
          />
        </CardContent>
      </Card>

      <AddClientDialog
        token={token}
        open={addOpen}
        onOpenChange={setAddOpen}
        onCreated={loadData}
      />

      <ClientDetailDialog
        token={token}
        company={detailClient}
        onClose={() => setDetailClient(null)}
        onUpdated={loadData}
        onOpenInvoice={(c) => setInvoiceTarget(c)}
      />

      {/* Set Trial Dialog */}
      <Dialog
        open={Boolean(trialTarget)}
        onOpenChange={(v) => {
          if (!v) setTrialTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader className="gap-1 pr-6 text-left">
            <DialogTitle className="text-base">{t('admin.setTrialTitle')}</DialogTitle>
            <DialogDescription className="text-xs">
              {t('admin.setTrialDesc', { name: trialTarget?.name ?? '' })}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSetTrial} className="space-y-3 pt-1">
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={trialNoExpiry}
                onChange={(e) => setTrialNoExpiry(e.target.checked)}
                className="size-3.5 accent-foreground"
              />
              <span>{t('admin.trialNoExpiry')}</span>
            </label>
            {!trialNoExpiry && (
              <div className="grid gap-1">
                <Label className="text-xs">{t('admin.trialDays')}</Label>
                <Input
                  type="number"
                  min={1}
                  value={trialDays}
                  onChange={(e) => setTrialDays(e.target.value)}
                  className="h-8 text-xs tabular-nums"
                  required
                />
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setTrialTarget(null)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" size="sm" disabled={busy}>
                {busy ? t('common.saving') : t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Activate Dialog */}
      <Dialog
        open={Boolean(activateTarget)}
        onOpenChange={(v) => {
          if (!v) setActivateTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader className="gap-1 pr-6 text-left">
            <DialogTitle className="text-base">{t('admin.activateTitle')}</DialogTitle>
            <DialogDescription className="text-xs">
              {t('admin.activateDesc', { name: activateTarget?.name ?? '' })}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleActivate} className="space-y-3 pt-1">
            <div className="grid gap-1">
              <Label className="text-xs">{t('admin.periodEndLabel')}</Label>
              <Input
                type="date"
                value={periodEndDate}
                onChange={(e) => setPeriodEndDate(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setActivateTarget(null)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" size="sm" disabled={busy}>
                {busy ? t('common.saving') : t('admin.actionActivate')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Generate Invoice Dialog */}
      <Dialog
        open={Boolean(invoiceTarget)}
        onOpenChange={(v) => {
          if (!v) setInvoiceTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader className="gap-1 pr-6 text-left">
            <DialogTitle className="text-base">{t('admin.invoiceModalTitle')}</DialogTitle>
            <DialogDescription className="text-xs">
              {t('admin.invoiceModalDesc', { name: invoiceTarget?.name ?? '' })}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateInvoice} className="space-y-2.5 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <div className="grid gap-1">
                <Label className="text-xs">{t('admin.periodStart')}</Label>
                <Input
                  type="date"
                  value={invStart}
                  onChange={(e) => setInvStart(e.target.value)}
                  className="h-8 text-xs"
                  required
                />
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">{t('admin.periodEnd')}</Label>
                <Input
                  type="date"
                  value={invEnd}
                  onChange={(e) => setInvEnd(e.target.value)}
                  className="h-8 text-xs"
                  required
                />
              </div>
            </div>
            <div className="grid gap-1">
              <Label className="text-xs">{t('admin.amountOverride')}</Label>
              <Input
                type="number"
                min={0}
                value={invAmountOverride}
                onChange={(e) => setInvAmountOverride(e.target.value)}
                placeholder={invoiceTarget ? String(invoiceTarget.estimatedMonthlyIdr) : ''}
                className="h-8 text-xs tabular-nums"
              />
            </div>
            <div className="grid gap-1">
              <Label className="text-xs">{t('admin.notes')}</Label>
              <Input
                value={invNotes}
                onChange={(e) => setInvNotes(e.target.value)}
                placeholder="Lorem ipsum dolor sit amet"
                className="h-8 text-xs"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setInvoiceTarget(null)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" size="sm" disabled={busy}>
                {busy ? t('common.saving') : t('admin.actionInvoice')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
