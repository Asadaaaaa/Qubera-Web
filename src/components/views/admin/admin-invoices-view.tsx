import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, FileText, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  createDataTableColumnHelper,
  DataTable,
  DataTableColumnHeader,
  DataTableRowActions,
  type DataTableColumnDef
} from '@/components/ui/data-table';
import {
  apiFetchPlatformInvoices,
  apiUpdatePlatformInvoice,
  formatIdr,
  type PlatformInvoiceItem
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface AdminInvoicesViewProps {
  token: string;
  refreshKey?: number;
}

const col = createDataTableColumnHelper<PlatformInvoiceItem>();

export function AdminInvoicesView({ token, refreshKey = 0 }: AdminInvoicesViewProps) {
  const { locale, t } = useI18n();
  const [invoices, setInvoices] = useState<PlatformInvoiceItem[]>([]);

  const loadData = useCallback(async () => {
    try {
      const list = await apiFetchPlatformInvoices(token);
      setInvoices(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load invoices');
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshKey]);

  const formatDate = (value: string) =>
    new Date(value).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

  const handleStatus = useCallback(
    async (invId: string, status: 'unpaid' | 'paid' | 'void') => {
      try {
        await apiUpdatePlatformInvoice(token, invId, { status });
        toast.success(t('admin.invoiceUpdatedToast'));
        await loadData();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update invoice');
      }
    },
    [loadData, t, token]
  );

  const columns = useMemo<Array<DataTableColumnDef<PlatformInvoiceItem>>>(
    () => [
      col.accessor('invoiceNumber', {
        id: 'invoiceNumber',
        meta: { label: t('account.invoicesColNumber'), className: 'font-mono text-xs font-medium' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('account.invoicesColNumber')} />
        ),
        cell: (info) => info.getValue()
      }),
      col.accessor('companyName', {
        id: 'company',
        meta: { label: t('admin.colClient'), className: 'text-xs font-medium' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('admin.colClient')} />
        ),
        cell: (info) => info.getValue()
      }),
      col.accessor((r) => `${r.periodStart} → ${r.periodEnd}`, {
        id: 'period',
        meta: { label: t('account.invoicesColPeriod'), className: 'text-xs text-muted-foreground' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('account.invoicesColPeriod')} />
        ),
        cell: (info) => info.getValue()
      }),
      col.accessor('amountIdr', {
        id: 'amount',
        meta: { label: t('account.invoicesColTotal'), className: 'text-xs tabular-nums font-medium' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('account.invoicesColTotal')} />
        ),
        cell: (info) => formatIdr(info.getValue())
      }),
      col.accessor('dueAt', {
        id: 'due',
        meta: { label: t('admin.colDue'), className: 'text-xs text-muted-foreground' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('admin.colDue')} />
        ),
        cell: (info) => formatDate(info.getValue())
      }),
      col.accessor('status', {
        id: 'status',
        filterFn: 'multiValue',
        meta: { label: t('common.status') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.status')} />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="text-[11px]">
            {t(`admin.invoiceStatus_${row.original.status}`)}
          </Badge>
        )
      }),
      col.display({
        id: 'actions',
        enableHiding: false,
        meta: { label: t('common.actions'), headerClassName: 'text-right w-[68px]', className: 'text-right' },
        header: () => <span>{t('common.actions')}</span>,
        cell: ({ row }) => {
          const inv = row.original;
          return (
            <DataTableRowActions
              actions={[
                {
                  id: 'paid',
                  label: t('admin.markPaid'),
                  icon: <CheckCircle2 className="size-3.5" />,
                  disabled: inv.status === 'paid',
                  onSelect: () => void handleStatus(inv.id, 'paid')
                },
                {
                  id: 'unpaid',
                  label: t('admin.markUnpaid'),
                  icon: <Clock className="size-3.5" />,
                  disabled: inv.status === 'unpaid',
                  onSelect: () => void handleStatus(inv.id, 'unpaid')
                },
                {
                  id: 'void',
                  label: t('admin.markVoid'),
                  icon: <XCircle className="size-3.5" />,
                  disabled: inv.status === 'void',
                  destructive: true,
                  separatorBefore: true,
                  onSelect: () => void handleStatus(inv.id, 'void')
                }
              ]}
            />
          );
        }
      })
    ],
    [handleStatus, locale, t]
  );

  const filters = useMemo(
    () => [
      {
        id: 'status',
        label: t('common.status'),
        options: (['unpaid', 'paid', 'void'] as const).map((s) => ({
          value: s,
          label: t(`admin.invoiceStatus_${s}`)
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
            <FileText className="size-4" />
            {t('admin.invoicesTitle')}
          </CardTitle>
          <CardDescription>{t('admin.invoicesDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={invoices}
            getRowId={(r) => r.id}
            filters={filters}
          />
        </CardContent>
      </Card>
    </div>
  );
}
