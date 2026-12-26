import { useMemo, useState } from 'react';
import { Eye } from 'lucide-react';
import { AttendanceChart } from '@/components/attendance-chart';
import { BranchDetailDialog, EmployeeDetailDialog, getInitials } from '@/components/entity-detail-dialogs';
import { SectionCards } from '@/components/section-cards';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  createDataTableColumnHelper,
  DataTable,
  DataTableColumnHeader,
  DataTableRowActions,
  type DataTableColumnDef
} from '@/components/ui/data-table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { BranchItem, EmployeeItem, TenantOverviewData } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface OverviewViewProps {
  overview: TenantOverviewData;
}

const employeeCol = createDataTableColumnHelper<EmployeeItem>();
const branchCol = createDataTableColumnHelper<BranchItem>();

export function OverviewView({ overview }: OverviewViewProps) {
  const { t } = useI18n();
  const [detailEmployee, setDetailEmployee] = useState<EmployeeItem | null>(null);
  const [detailBranch, setDetailBranch] = useState<BranchItem | null>(null);

  const assignedCountByBranch = useMemo(() => {
    const counts = new Map<string, number>();
    for (const emp of overview.employees) {
      for (const b of emp.branches) {
        counts.set(b.branchId, (counts.get(b.branchId) ?? 0) + 1);
      }
    }
    return counts;
  }, [overview.employees]);

  const employeeColumns = useMemo<Array<DataTableColumnDef<EmployeeItem>>>(
    () => [
      employeeCol.accessor('employeeCode', {
        id: 'employeeCode',
        meta: { label: t('overview.colCode'), className: 'font-mono text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('overview.colCode')} />
        ),
        cell: (info) => info.getValue()
      }),
      employeeCol.accessor('name', {
        id: 'name',
        meta: { label: t('overview.colName'), className: 'font-medium' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('overview.colName')} />
        ),
        cell: ({ row }) => (
            <div className="flex items-center gap-2">
              <Avatar className="size-6 shrink-0">
                {row.original.photoUrl && (
                  <AvatarImage src={row.original.photoUrl} alt={row.original.name} />
                )}
                <AvatarFallback className="text-[10px] font-medium">
                  {getInitials(row.original.name)}
                </AvatarFallback>
              </Avatar>
              <span className="truncate">{row.original.name}</span>
            </div>
          )
      }),
      employeeCol.accessor(
        (row) => (row.email ? `@${row.username} · ${row.email}` : `@${row.username}`),
        {
          id: 'identity',
          meta: { label: t('overview.colIdentity'), className: 'text-xs text-muted-foreground' },
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title={t('overview.colIdentity')} />
          ),
          cell: (info) => info.getValue()
        }
      ),
      employeeCol.accessor((row) => row.branches.map((b) => b.branchCode).join(', '), {
        id: 'branches',
        meta: { label: t('overview.colBranches'), className: 'text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('overview.colBranches')} />
        ),
        cell: (info) => info.getValue() || '—'
      }),
      employeeCol.accessor((row) => row.roles.join(', '), {
        id: 'roles',
        filterFn: 'multiValue',
        meta: { label: t('overview.colRoles') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('overview.colRoles')} />
        ),
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {row.original.roles.map((r) => (
              <Badge key={r} variant="secondary" className="text-[11px]">
                {r}
              </Badge>
            ))}
          </div>
        )
      }),
      employeeCol.accessor('employmentStatus', {
        id: 'employmentStatus',
        filterFn: 'multiValue',
        meta: { label: t('overview.colStatus') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('overview.colStatus')} />
        ),
        cell: (info) => (
          <Badge variant="outline" className="capitalize text-[11px]">
            {info.getValue()}
          </Badge>
        )
      }),
      employeeCol.display({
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
                onSelect: () => setDetailEmployee(row.original)
              }
            ]}
          />
        )
      })
    ],
    [t]
  );

  const branchColumns = useMemo<Array<DataTableColumnDef<BranchItem>>>(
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
        cell: (info) => info.getValue()
      }),
      branchCol.accessor((row) => row.address ?? '', {
        id: 'address',
        meta: { label: t('common.address'), className: 'text-xs text-muted-foreground' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.address')} />
        ),
        cell: (info) => info.getValue() || t('common.notFilled')
      }),
      branchCol.accessor('timezone', {
        id: 'timezone',
        meta: { label: t('common.timezone'), className: 'text-xs font-mono' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.timezone')} />
        ),
        cell: (info) => info.getValue()
      }),
      branchCol.accessor((row) => (row.isHeadquarters ? t('common.hq') : t('common.branch')), {
        id: 'type',
        filterFn: 'multiValue',
        meta: { label: t('common.type') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.type')} />
        ),
        cell: ({ row }) => (
          <Badge
            variant={row.original.isHeadquarters ? 'default' : 'secondary'}
            className="text-[11px]"
          >
            {row.original.isHeadquarters ? t('common.hq') : t('common.branch')}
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

  const employeeFilters = useMemo(
    () => [
      {
        id: 'roles',
        label: t('overview.colRoles'),
        options: overview.roles.map((r) => ({ value: r.slug, label: r.name }))
      },
      {
        id: 'employmentStatus',
        label: t('overview.colStatus'),
        options: [
          { value: 'active', label: t('common.active') },
          { value: 'inactive', label: t('common.inactive') }
        ]
      }
    ],
    [overview.roles, t]
  );

  const branchFilters = useMemo(
    () => [
      {
        id: 'type',
        label: t('common.type'),
        options: [
          { value: t('common.hq'), label: t('common.hq') },
          { value: t('common.branch'), label: t('common.branch') }
        ]
      }
    ],
    [t]
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 p-4 lg:p-6">
      <SectionCards overview={overview} />
      <AttendanceChart />

      <div className="min-w-0">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('overview.tableTitle')}</CardTitle>
            <CardDescription>
              {t('overview.tableDesc', { company: overview.company.name })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="employees">
              <TabsList className="mb-3">
                <TabsTrigger value="employees">
                  {t('overview.tabEmployees', { count: overview.employees.length })}
                </TabsTrigger>
                <TabsTrigger value="branches">
                  {t('overview.tabBranches', { count: overview.branches.length })}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="employees">
                <DataTable
                  columns={employeeColumns}
                  data={overview.employees}
                  getRowId={(row) => row.id}
                  onRowClick={(emp) => setDetailEmployee(emp)}
                  filters={employeeFilters}
                  searchPlaceholder={t('common.searchEmployeesPlaceholder')}
                  emptyMessage={t('overview.emptyEmployees')}
                />
              </TabsContent>

              <TabsContent value="branches">
                <DataTable
                  columns={branchColumns}
                  data={overview.branches}
                  getRowId={(row) => row.id}
                  onRowClick={(branch) => setDetailBranch(branch)}
                  filters={branchFilters}
                  searchPlaceholder={t('table.searchPlaceholder')}
                  emptyMessage={t('overview.emptyBranches')}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <EmployeeDetailDialog
        employee={detailEmployee}
        onClose={() => setDetailEmployee(null)}
      />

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
