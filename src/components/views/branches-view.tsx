import { useMemo, useState, type FormEvent } from 'react';
import { Eye, GitBranch, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { BranchDetailDialog } from '@/components/entity-detail-dialogs';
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
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiCreateBranch, type BranchItem, type TenantOverviewData } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface BranchesViewProps {
  token: string;
  companyId: string;
  overview: TenantOverviewData;
  isOnline: boolean;
  onRefresh: () => Promise<void>;
}

const branchCol = createDataTableColumnHelper<BranchItem>();

export function BranchesView({
  token,
  companyId,
  overview,
  isOnline,
  onRefresh
}: BranchesViewProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [detailBranch, setDetailBranch] = useState<BranchItem | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const columns = useMemo<Array<DataTableColumnDef<BranchItem>>>(
    () => [
      branchCol.accessor('code', {
        id: 'code',
        meta: { label: t('common.code'), className: 'font-mono text-xs font-medium' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.code')} />
        ),
        cell: (info) => info.getValue()
      }),
      branchCol.accessor('name', {
        id: 'name',
        meta: { label: t('common.name'), className: 'font-medium' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.name')} />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span>{row.original.name}</span>
            {row.original.isHeadquarters && (
              <Badge variant="default" className="text-[10px]">
                {t('common.hq')}
              </Badge>
            )}
          </div>
        )
      }),
      branchCol.accessor((row) => row.address ?? '', {
        id: 'address',
        meta: { label: t('common.address'), className: 'text-xs text-muted-foreground' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.address')} />
        ),
        cell: (info) => info.getValue() || '—'
      }),
      branchCol.accessor('timezone', {
        id: 'timezone',
        filterFn: 'multiValue',
        meta: { label: t('common.timezone'), className: 'text-xs font-mono' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.timezone')} />
        ),
        cell: (info) => info.getValue()
      }),
      branchCol.accessor((row) => (row.isActive ? t('common.active') : t('common.inactive')), {
        id: 'status',
        filterFn: 'multiValue',
        meta: { label: t('common.status') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.status')} />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="text-[11px]">
            {row.original.isActive ? t('common.active') : t('common.inactive')}
          </Badge>
        )
      }),
      branchCol.display({
        id: 'actions',
        enableHiding: false,
        meta: {
          label: t('employees.colActions'),
          headerClassName: 'text-right w-[72px]',
          className: 'text-right'
        },
        header: () => <span>{t('employees.colActions')}</span>,
        cell: ({ row }) => (
          <DataTableRowActions
            actions={[
              {
                id: 'view',
                label: t('employees.viewDetails'),
                icon: <Eye className="size-3.5" />,
                onSelect: () => setDetailBranch(row.original)
              }
            ]}
          />
        )
      })
    ],
    [t]
  );

  const assignedCountByBranch = useMemo(() => {
    const counts = new Map<string, number>();
    for (const emp of overview.employees) {
      for (const b of emp.branches) {
        counts.set(b.branchId, (counts.get(b.branchId) ?? 0) + 1);
      }
    }
    return counts;
  }, [overview.employees]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiCreateBranch(token, companyId, {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        address: address.trim() || undefined
      });
      toast.success(t('branches.createdToast', { name: name.trim() }));
      setName('');
      setCode('');
      setAddress('');
      setOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('branches.createError'));
    } finally {
      setSubmitting(false);
    }
  }

  const addBranchAction = (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="h-8 text-xs" disabled={!isOnline}>
          <Plus className="size-3.5 mr-1.5" />
          {t('branches.addButton')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="gap-1 pr-6 text-left">
          <DialogTitle className="text-base">{t('branches.dialogTitle')}</DialogTitle>
          <DialogDescription className="text-xs">
            {t('branches.dialogDesc', { company: overview.company.name })}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleCreate} className="grid gap-3 pt-1">
          <div className="grid gap-1">
            <Label htmlFor="branch-name" className="text-xs">{t('branches.nameLabel')}</Label>
            <Input
              id="branch-name"
              placeholder={t('branches.namePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-8 text-xs"
              required
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="branch-code" className="text-xs">{t('branches.codeLabel')}</Label>
            <Input
              id="branch-code"
              placeholder={t('branches.codePlaceholder')}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="h-8 font-mono text-xs"
              required
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="branch-address" className="text-xs">{t('branches.addressLabel')}</Label>
            <Input
              id="branch-address"
              placeholder={t('branches.addressPlaceholder')}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-8 text-xs"
            />
          </div>
          <DialogFooter className="pt-1">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? t('common.saving') : t('branches.submitButton')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );

  const branchFilters = useMemo(() => {
    const timezones = Array.from(new Set(overview.branches.map((b) => b.timezone)));
    return [
      {
        id: 'status',
        label: t('common.status'),
        options: [
          { value: t('common.active'), label: t('common.active') },
          { value: t('common.inactive'), label: t('common.inactive') }
        ]
      },
      {
        id: 'timezone',
        label: t('common.timezone'),
        options: timezones.map((tz) => ({ value: tz, label: tz }))
      }
    ];
  }, [overview.branches, t]);

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 p-4 lg:p-6">
      <Card>
        <CardHeader className="space-y-1">
          <CardTitle className="text-base flex items-center gap-2">
            <GitBranch className="size-4" />
            {t('branches.cardTitle', { count: overview.branches.length })}
          </CardTitle>
          <CardDescription>{t('branches.cardDesc')}</CardDescription>
        </CardHeader>

        <CardContent>
          <DataTable
            columns={columns}
            data={overview.branches}
            getRowId={(row) => row.id}
            onRowClick={(branch) => setDetailBranch(branch)}
            filters={branchFilters}
            actionBar={addBranchAction}
            searchPlaceholder={t('table.searchPlaceholder')}
            emptyMessage={t('overview.emptyBranches')}
          />
        </CardContent>
      </Card>

      <BranchDetailDialog
        branch={detailBranch}
        assignedEmployeeCount={
          detailBranch ? (assignedCountByBranch.get(detailBranch.id) ?? 0) : 0
        }
        onClose={() => setDetailBranch(null)}
      />
    </div>
  );
}
