import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  MapPin,
  Pencil,
  Plus,
  Users,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { getInitials } from '@/components/entity-detail-dialogs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  apiDecideApproval,
  apiFetchAttendanceOverview,
  apiSetAttendanceStatus,
  type AttendanceApprovalItem,
  type AttendanceOverviewData,
  type AttendanceRecordItem,
  type AttendanceStatusType,
  type TenantOverviewData
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface EmployeeMonitorViewProps {
  token: string;
  companyId: string;
  overview: TenantOverviewData;
  permissions: string[];
  isOnline: boolean;
}

interface EmployeeMonthlyRecapRow {
  employeeId: string;
  employeeCode: string;
  name: string;
  username: string;
  photoUrl: string | null;
  shiftName: string | null;
  present: number;
  late: number;
  permission: number;
  sick: number;
  dayOff: number;
  leave: number;
  absent: number;
  pending: number;
  rejected: number;
  totalMinutes: number;
  records: AttendanceRecordItem[];
}

function getCurrentJakartaMonth(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit'
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  return `${y}-${m}`;
}

function getCurrentJakartaDate(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(month: string, locale: string): string {
  const [y, m] = month.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, 15));
  return dt.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

function formatTimeShort(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function recordDurationMinutes(rec: AttendanceRecordItem): number {
  if (!rec.clockInAt || !rec.clockOutAt) return 0;
  const start = new Date(rec.clockInAt).getTime();
  const end = new Date(rec.clockOutAt).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  return Math.round((end - start) / 60000);
}

function formatHours(minutes: number): string {
  if (minutes <= 0) return '0h';
  const hours = minutes / 60;
  return `${hours.toFixed(1)}h`;
}

function buildCalendarCells(month: string): Array<{ date: string | null; day: number | null }> {
  const [y, m] = month.split('-').map(Number);
  const year = y ?? 2026;
  const monthIdx = (m ?? 1) - 1;
  const firstDay = new Date(Date.UTC(year, monthIdx, 1));
  // Convert Sun=0..Sat=6 to Mon=0..Sun=6
  const leadEmpty = (firstDay.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();

  const cells: Array<{ date: string | null; day: number | null }> = [];
  for (let i = 0; i < leadEmpty; i += 1) cells.push({ date: null, day: null });
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push({
      date: `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      day: d
    });
  }
  while (cells.length % 7 !== 0) cells.push({ date: null, day: null });
  return cells;
}

const recapCol = createDataTableColumnHelper<EmployeeMonthlyRecapRow>();
const recordCol = createDataTableColumnHelper<AttendanceRecordItem>();
const approvalCol = createDataTableColumnHelper<AttendanceApprovalItem>();

export function EmployeeMonitorView({
  token,
  companyId,
  overview,
  permissions,
  isOnline
}: EmployeeMonitorViewProps) {
  const { t, locale } = useI18n();
  const canApprove = permissions.includes('attendance:approve');
  const todayStr = useMemo(() => getCurrentJakartaDate(), []);

  const [month, setMonth] = useState<string>(() => getCurrentJakartaMonth());
  const [selectedDate, setSelectedDate] = useState<string>(() => getCurrentJakartaDate());
  const [data, setData] = useState<AttendanceOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('recap');

  const [detailEmployee, setDetailEmployee] = useState<EmployeeMonthlyRecapRow | null>(null);
  const [detailRecord, setDetailRecord] = useState<AttendanceRecordItem | null>(null);
  const [detailApproval, setDetailApproval] = useState<AttendanceApprovalItem | null>(null);
  const [decidingId, setDecidingId] = useState<string | null>(null);

  // Set Status modal state (HR direct entry for Hadir / Izin / Sakit / Libur / Cuti / Alpha)
  const [setStatusOpen, setSetStatusOpen] = useState(false);
  const [statusEmpId, setStatusEmpId] = useState('');
  const [statusDate, setStatusDate] = useState(() => getCurrentJakartaDate());
  const [statusValue, setStatusValue] = useState<AttendanceStatusType>('permission');
  const [statusNote, setStatusNote] = useState('');
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  function openSetStatusModal(employeeId?: string, date?: string) {
    setStatusEmpId(employeeId ?? overview.employees[0]?.id ?? '');
    setStatusDate(date ?? selectedDate ?? todayStr);
    setStatusValue('permission');
    setStatusNote('');
    setSetStatusOpen(true);
  }

  async function handleSaveStatus(e: FormEvent) {
    e.preventDefault();
    if (!statusEmpId) return;
    setStatusSubmitting(true);
    try {
      await apiSetAttendanceStatus(token, companyId, {
        employeeId: statusEmpId,
        workDate: statusDate,
        status: statusValue,
        reason: statusNote.trim() || undefined
      });
      toast.success(t('attendance.setStatusSaved'));
      setSetStatusOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save attendance status');
    } finally {
      setStatusSubmitting(false);
    }
  }

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const next = await apiFetchAttendanceOverview(token, companyId, month);
      setData(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.loadWorkspaceError'));
    } finally {
      setLoading(false);
    }
  }, [token, companyId, month, t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Keep selectedDate within active month when switching months
  useEffect(() => {
    if (!selectedDate.startsWith(month)) {
      if (todayStr.startsWith(month)) setSelectedDate(todayStr);
      else setSelectedDate(`${month}-01`);
    }
  }, [month, selectedDate, todayStr]);

  const statusLabel = (status: string) => {
    switch (status) {
      case 'present':
        return t('attendance.status_present');
      case 'late':
        return t('attendance.status_late');
      case 'permission':
        return t('attendance.status_permission');
      case 'sick':
        return t('attendance.status_sick');
      case 'day_off':
        return t('attendance.status_day_off');
      case 'leave':
        return t('attendance.status_leave');
      case 'absent':
        return t('attendance.status_absent');
      case 'pending_approval':
        return t('attendance.status_pending_approval');
      case 'pending':
        return t('attendance.status_pending');
      case 'approved':
        return t('attendance.status_approved');
      case 'rejected':
        return t('attendance.status_rejected');
      default:
        return status;
    }
  };

  const requestTypeLabel = (type: string) => {
    switch (type) {
      case 'permission':
        return t('attendance.type_permission');
      case 'sick':
        return t('attendance.type_sick');
      case 'leave':
        return t('attendance.type_leave');
      default:
        return t('attendance.type_out_of_radius');
    }
  };

  async function handleDecideApproval(id: string, decision: 'approved' | 'rejected') {
    setDecidingId(id);
    try {
      await apiDecideApproval(token, companyId, id, { decision });
      toast.success(t('attendance.approvalDecided', { status: statusLabel(decision) }));
      setDetailApproval(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit decision');
    } finally {
      setDecidingId(null);
    }
  }

  const monthRecords = data?.records ?? [];
  const approvals = data?.approvals ?? [];
  const monthApprovalsPending = approvals.filter((a) => a.status === 'pending').length;

  // Group records by date for the Calendar Card
  const recordsByDate = useMemo(() => {
    const map = new Map<string, AttendanceRecordItem[]>();
    for (const r of monthRecords) {
      const list = map.get(r.workDate) ?? [];
      list.push(r);
      map.set(r.workDate, list);
    }
    return map;
  }, [monthRecords]);

  // Build Per-Employee Monthly Recap (includes employees with 0 check-ins!)
  const employeeRecapRows = useMemo<EmployeeMonthlyRecapRow[]>(() => {
    const byEmp = new Map<string, EmployeeMonthlyRecapRow>();

    for (const emp of overview.employees) {
      byEmp.set(emp.id, {
        employeeId: emp.id,
        employeeCode: emp.employeeCode,
        name: emp.name,
        username: emp.username,
        photoUrl: emp.photoUrl,
        shiftName: emp.shiftName,
        present: 0,
        late: 0,
        permission: 0,
        sick: 0,
        dayOff: 0,
        leave: 0,
        absent: 0,
        pending: 0,
        rejected: 0,
        totalMinutes: 0,
        records: []
      });
    }

    for (const r of monthRecords) {
      let row = byEmp.get(r.employeeId);
      if (!row) {
        row = {
          employeeId: r.employeeId,
          employeeCode: r.employeeCode,
          name: r.employeeName,
          username: r.employeeUsername,
          photoUrl: r.employeePhotoUrl,
          shiftName: r.shiftName,
          present: 0,
          late: 0,
          permission: 0,
          sick: 0,
          dayOff: 0,
          leave: 0,
          absent: 0,
          pending: 0,
          rejected: 0,
          totalMinutes: 0,
          records: []
        };
        byEmp.set(r.employeeId, row);
      }
      if (r.status === 'present') row.present += 1;
      else if (r.status === 'late') row.late += 1;
      else if (r.status === 'permission') row.permission += 1;
      else if (r.status === 'sick') row.sick += 1;
      else if (r.status === 'day_off') row.dayOff += 1;
      else if (r.status === 'leave') row.leave += 1;
      else if (r.status === 'absent') row.absent += 1;
      else if (r.status === 'pending_approval') row.pending += 1;
      else if (r.status === 'rejected') row.rejected += 1;
      row.totalMinutes += recordDurationMinutes(r);
      row.records.push(r);
    }

    return Array.from(byEmp.values()).sort((a, b) =>
      a.employeeCode.localeCompare(b.employeeCode)
    );
  }, [overview.employees, monthRecords]);

  // Monthly KPI Aggregates (all 6 presensi types)
  const totalPresentMonth = monthRecords.filter(
    (r) => r.status === 'present' || r.status === 'late'
  ).length;
  const totalLateMonth = monthRecords.filter((r) => r.status === 'late').length;
  const totalPermissionMonth = monthRecords.filter((r) => r.status === 'permission').length;
  const totalSickMonth = monthRecords.filter((r) => r.status === 'sick').length;
  const totalDayOffMonth = monthRecords.filter((r) => r.status === 'day_off').length;
  const totalLeaveMonth = monthRecords.filter((r) => r.status === 'leave').length;
  const totalAbsentMonth = monthRecords.filter((r) => r.status === 'absent').length;
  const totalMinutesMonth = monthRecords.reduce((acc, r) => acc + recordDurationMinutes(r), 0);

  const selectedDayRecords = recordsByDate.get(selectedDate) ?? [];
  const calendarCells = useMemo(() => buildCalendarCells(month), [month]);
  const monthLabel = formatMonthLabel(month, locale);
  const weekdayHeaders = [
    t('attendance.day1'),
    t('attendance.day2'),
    t('attendance.day3'),
    t('attendance.day4'),
    t('attendance.day5'),
    t('attendance.day6'),
    t('attendance.day7')
  ];

  const recapColumns = useMemo<Array<DataTableColumnDef<EmployeeMonthlyRecapRow>>>(
    () => [
      recapCol.accessor('employeeCode', {
        id: 'employeeCode',
        meta: { label: t('common.code'), className: 'font-mono text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.code')} />
        ),
        cell: (info) => info.getValue()
      }),
      recapCol.accessor((row) => `${row.name} @${row.username}`, {
        id: 'employee',
        meta: { label: t('attendance.colEmployee') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('attendance.colEmployee')} />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <Avatar className="size-7 shrink-0">
              {row.original.photoUrl && (
                <AvatarImage src={row.original.photoUrl} alt={row.original.name} />
              )}
              <AvatarFallback className="text-[10px] font-medium">
                {getInitials(row.original.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="truncate font-medium text-sm">{row.original.name}</div>
              <div className="truncate text-[11px] text-muted-foreground">
                @{row.original.username}
              </div>
            </div>
          </div>
        )
      }),
      recapCol.accessor((row) => row.shiftName ?? '', {
        id: 'shift',
        meta: { label: t('attendance.assignedShift'), className: 'text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('attendance.assignedShift')} />
        ),
        cell: ({ row }) =>
          row.original.shiftName ? (
            <Badge variant="outline" className="text-[11px]">
              {row.original.shiftName}
            </Badge>
          ) : (
            <span className="text-muted-foreground">—</span>
          )
      }),
      recapCol.accessor((row) => row.present + row.late, {
        id: 'present',
        meta: { label: t('attendance.status_present'), className: 'font-mono text-xs font-medium' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('attendance.status_present')} />
        ),
        cell: (info) => info.getValue()
      }),
      recapCol.accessor('permission', {
        id: 'permission',
        meta: { label: t('attendance.status_permission'), className: 'font-mono text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('attendance.status_permission')} />
        ),
        cell: (info) => info.getValue()
      }),
      recapCol.accessor('sick', {
        id: 'sick',
        meta: { label: t('attendance.status_sick'), className: 'font-mono text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('attendance.status_sick')} />
        ),
        cell: (info) => info.getValue()
      }),
      recapCol.accessor('dayOff', {
        id: 'dayOff',
        meta: { label: t('attendance.status_day_off'), className: 'font-mono text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('attendance.status_day_off')} />
        ),
        cell: (info) => info.getValue()
      }),
      recapCol.accessor('leave', {
        id: 'leave',
        meta: { label: t('attendance.status_leave'), className: 'font-mono text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('attendance.status_leave')} />
        ),
        cell: (info) => info.getValue()
      }),
      recapCol.accessor('absent', {
        id: 'absent',
        meta: { label: t('attendance.status_absent'), className: 'font-mono text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('attendance.status_absent')} />
        ),
        cell: (info) => info.getValue()
      }),
      recapCol.accessor('totalMinutes', {
        id: 'hours',
        meta: { label: t('monitor.colHours'), className: 'font-mono text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('monitor.colHours')} />
        ),
        cell: ({ row }) => formatHours(row.original.totalMinutes)
      }),
      recapCol.display({
        id: 'actions',
        enableHiding: false,
        meta: { label: t('common.actions'), headerClassName: 'text-right w-[64px]', className: 'text-right' },
        header: () => <span>{t('common.actions')}</span>,
        cell: ({ row }) => {
          const actions = [
            {
              id: 'view',
              label: t('attendance.viewDetails'),
              icon: <Eye className="size-3.5" />,
              onSelect: () => setDetailEmployee(row.original)
            }
          ];
          if (canApprove) {
            actions.push({
              id: 'set-status',
              label: t('attendance.setStatusBtn'),
              icon: <Pencil className="size-3.5" />,
              onSelect: () => openSetStatusModal(row.original.employeeId, selectedDate)
            });
          }
          return <DataTableRowActions actions={actions} />;
        }
      })
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t]
  );

  const recordColumns = useMemo<Array<DataTableColumnDef<AttendanceRecordItem>>>(
    () => [
      recordCol.accessor('workDate', {
        id: 'workDate',
        meta: { label: t('attendance.colDate'), className: 'font-mono text-xs' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.colDate')} />,
        cell: (info) => info.getValue()
      }),
      recordCol.accessor('employeeName', {
        id: 'employeeName',
        meta: { label: t('attendance.colEmployee'), className: 'font-medium' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.colEmployee')} />,
        cell: ({ row }) => (
          <div>
            <div>{row.original.employeeName}</div>
            <div className="text-xs text-muted-foreground font-mono">{row.original.employeeCode}</div>
          </div>
        )
      }),
      recordCol.accessor((row) => row.locationName ?? '—', {
        id: 'locationName',
        meta: { label: t('attendance.colLocation'), className: 'text-xs' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.colLocation')} />,
        cell: (info) => info.getValue()
      }),
      recordCol.accessor((row) => formatTimeShort(row.clockInAt), {
        id: 'clockIn',
        meta: { label: t('attendance.colClockIn'), className: 'font-mono text-xs' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.colClockIn')} />,
        cell: (info) => info.getValue()
      }),
      recordCol.accessor((row) => formatTimeShort(row.clockOutAt), {
        id: 'clockOut',
        meta: { label: t('attendance.colClockOut'), className: 'font-mono text-xs' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.colClockOut')} />,
        cell: (info) => info.getValue()
      }),
      recordCol.accessor((row) => recordDurationMinutes(row), {
        id: 'hours',
        meta: { label: t('monitor.colHours'), className: 'font-mono text-xs' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('monitor.colHours')} />,
        cell: ({ row }) => formatHours(recordDurationMinutes(row.original))
      }),
      recordCol.accessor('status', {
        id: 'status',
        meta: { label: t('common.status') },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('common.status')} />,
        cell: ({ row }) => (
          <Badge variant={row.original.status === 'present' ? 'default' : 'outline'} className="text-[11px]">
            {statusLabel(row.original.status)}
          </Badge>
        )
      }),
      recordCol.display({
        id: 'actions',
        enableHiding: false,
        meta: { label: t('common.actions'), headerClassName: 'text-right w-[64px]', className: 'text-right' },
        header: () => <span>{t('common.actions')}</span>,
        cell: ({ row }) => (
          <DataTableRowActions
            actions={[
              {
                id: 'view',
                label: t('attendance.viewDetails'),
                icon: <Eye className="size-3.5" />,
                onSelect: () => setDetailRecord(row.original)
              }
            ]}
          />
        )
      })
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t]
  );

  const approvalColumns = useMemo<Array<DataTableColumnDef<AttendanceApprovalItem>>>(
    () => [
      approvalCol.accessor('workDate', {
        id: 'workDate',
        meta: { label: t('attendance.colDate'), className: 'font-mono text-xs' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.colDate')} />,
        cell: (info) => info.getValue()
      }),
      approvalCol.accessor('employeeName', {
        id: 'employeeName',
        meta: { label: t('attendance.colEmployee'), className: 'font-medium' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.colEmployee')} />,
        cell: ({ row }) => (
          <div>
            <div>{row.original.employeeName}</div>
            <div className="text-xs text-muted-foreground font-mono">{row.original.employeeCode}</div>
          </div>
        )
      }),
      approvalCol.accessor('type', {
        id: 'type',
        meta: { label: t('attendance.colType'), className: 'text-xs' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.colType')} />,
        cell: ({ row }) => (
          <Badge variant="outline" className="text-[10px]">
            {requestTypeLabel(row.original.type)}
          </Badge>
        )
      }),
      approvalCol.accessor('reason', {
        id: 'reason',
        meta: { label: t('attendance.colReason'), className: 'text-xs max-w-[220px] truncate' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.colReason')} />,
        cell: (info) => info.getValue()
      }),
      approvalCol.accessor('status', {
        id: 'status',
        meta: { label: t('common.status') },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('common.status')} />,
        cell: ({ row }) => (
          <Badge variant={row.original.status === 'approved' ? 'default' : 'outline'} className="text-[11px]">
            {statusLabel(row.original.status)}
          </Badge>
        )
      }),
      approvalCol.display({
        id: 'actions',
        enableHiding: false,
        meta: { label: t('common.actions'), headerClassName: 'text-right w-[64px]', className: 'text-right' },
        header: () => <span>{t('common.actions')}</span>,
        cell: ({ row }) => {
          const item = row.original;
          const actions = [
            {
              id: 'view',
              label: t('attendance.viewDetails'),
              icon: <Eye className="size-3.5" />,
              onSelect: () => setDetailApproval(item)
            }
          ];
          if (item.status === 'pending' && canApprove) {
            actions.push(
              {
                id: 'approve',
                label: t('attendance.approve'),
                icon: <Check className="size-3.5" />,
                onSelect: () => void handleDecideApproval(item.id, 'approved')
              },
              {
                id: 'reject',
                label: t('attendance.reject'),
                icon: <X className="size-3.5" />,
                onSelect: () => void handleDecideApproval(item.id, 'rejected')
              }
            );
          }
          return <DataTableRowActions actions={actions} />;
        }
      })
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, canApprove]
  );

  if (loading && !data) {
    return (
      <div className="w-full min-w-0 p-4 lg:p-6 space-y-4">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 p-4 lg:p-6 space-y-6">
      {/* Month Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold tracking-tight">{t('monitor.monthlyRecapTitle')}</h2>
          <p className="text-xs text-muted-foreground">{monthLabel}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            aria-label={t('monitor.prevMonth')}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 min-w-[130px] text-xs font-medium"
            onClick={() => {
              const cur = getCurrentJakartaMonth();
              setMonth(cur);
              setSelectedDate(todayStr);
            }}
          >
            {monthLabel}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            aria-label={t('monitor.nextMonth')}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      {/* Monthly Recap KPI Cards (2-col mobile / 4-col desktop) */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Card className="py-3.5">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">{t('monitor.kpiTotalPresent')}</CardDescription>
            <CardTitle className="text-xl font-semibold tabular-nums">{totalPresentMonth}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-3.5">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">{t('monitor.kpiTotalLate')}</CardDescription>
            <CardTitle className="text-xl font-semibold tabular-nums">{totalLateMonth}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-3.5">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">{t('monitor.kpiTotalPending')}</CardDescription>
            <CardTitle className="text-xl font-semibold tabular-nums">{monthApprovalsPending}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-3.5">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">{t('monitor.kpiTotalHours')}</CardDescription>
            <CardTitle className="font-mono text-xl font-semibold tabular-nums">
              {formatHours(totalMinutesMonth)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* 6 Attendance Types Monthly Breakdown Strip */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {[
          { label: t('attendance.status_present'), value: totalPresentMonth },
          { label: t('attendance.status_permission'), value: totalPermissionMonth },
          { label: t('attendance.status_sick'), value: totalSickMonth },
          { label: t('attendance.status_day_off'), value: totalDayOffMonth },
          { label: t('attendance.status_leave'), value: totalLeaveMonth },
          { label: t('attendance.status_absent'), value: totalAbsentMonth }
        ].map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between rounded-lg border bg-card px-3 py-2 text-xs"
          >
            <span className="truncate text-muted-foreground">{item.label}</span>
            <span className="font-mono font-semibold tabular-nums">{item.value}</span>
          </div>
        ))}
      </div>

      {/* Attendance Calendar Card + Selected Day Breakdown */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="size-4" />
              {t('monitor.calendarTitle')}
            </CardTitle>
            <CardDescription>{t('monitor.calendarDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">
              {weekdayHeaders.map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell, idx) => {
                if (!cell.date) {
                  return <div key={`empty-${idx}`} className="h-12 sm:h-14" />;
                }
                const dayRecs = recordsByDate.get(cell.date) ?? [];
                const presentCount = dayRecs.filter(
                  (r) => r.status === 'present' || r.status === 'late'
                ).length;
                const pendingCount = dayRecs.filter((r) => r.status === 'pending_approval').length;
                const isSelected = cell.date === selectedDate;
                const isToday = cell.date === todayStr;

                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => setSelectedDate(cell.date!)}
                    className={`flex h-12 sm:h-14 flex-col items-center justify-between rounded-lg border p-1.5 text-xs transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : isToday
                          ? 'border-foreground/50 bg-muted/60 hover:bg-muted'
                          : 'border-border bg-transparent hover:bg-muted/50'
                    }`}
                  >
                    <span className="font-mono text-[11px] font-medium">{cell.day}</span>
                    <div className="flex items-center gap-1">
                      {presentCount > 0 && (
                        <span
                          className={`rounded-sm px-1 font-mono text-[9px] leading-tight ${
                            isSelected
                              ? 'bg-primary-foreground/20 text-primary-foreground'
                              : 'bg-foreground/10 text-foreground'
                          }`}
                        >
                          {presentCount}
                        </span>
                      )}
                      {pendingCount > 0 && (
                        <span
                          className={`size-1.5 rounded-full ${
                            isSelected ? 'bg-primary-foreground' : 'bg-muted-foreground'
                          }`}
                          title={`${pendingCount} pending`}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between gap-2 text-base">
              <span className="flex items-center gap-2">
                <Clock className="size-4" />
                {t('monitor.selectedDayTitle')}
              </span>
              <span className="font-mono text-xs font-normal text-muted-foreground">
                {selectedDate}
              </span>
            </CardTitle>
            <CardDescription>
              {t('monitor.dayCountPresent', {
                count: selectedDayRecords.filter(
                  (r) => r.status === 'present' || r.status === 'late'
                ).length
              })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {selectedDayRecords.length === 0 ? (
              <div className="flex h-48 items-center justify-center rounded-lg border border-dashed px-4 text-center text-xs text-muted-foreground">
                {t('monitor.selectedDayEmpty')}
              </div>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {selectedDayRecords.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => setDetailRecord(rec)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border p-2.5 text-left text-xs transition-colors hover:bg-muted/50"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar className="size-7 shrink-0">
                        {rec.employeePhotoUrl && (
                          <AvatarImage src={rec.employeePhotoUrl} alt={rec.employeeName} />
                        )}
                        <AvatarFallback className="text-[10px]">
                          {getInitials(rec.employeeName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="truncate font-medium">{rec.employeeName}</div>
                        <div className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                          <MapPin className="size-3 shrink-0" />
                          <span className="truncate">{rec.locationName ?? '—'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right space-y-1">
                      <div className="font-mono text-[11px]">
                        {formatTimeShort(rec.clockInAt)} – {formatTimeShort(rec.clockOutAt)}
                      </div>
                      <Badge
                        variant={rec.status === 'present' ? 'default' : 'outline'}
                        className="text-[10px]"
                      >
                        {statusLabel(rec.status)}
                      </Badge>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Tabs: Employee Recap (default), Records, Approvals */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-fit">
          <TabsTrigger value="recap">{t('monitor.tabRecap')}</TabsTrigger>
          <TabsTrigger value="records">{t('attendance.tabRecords')}</TabsTrigger>
          {canApprove && (
            <TabsTrigger value="approvals">
              {t('attendance.tabApprovals')}
              {monthApprovalsPending > 0 ? ` (${monthApprovalsPending})` : ''}
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="recap">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="size-4" />
                {t('monitor.recapTableTitle')}
              </CardTitle>
              <CardDescription>{t('monitor.recapTableDesc', { month: monthLabel })}</CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={recapColumns}
                data={employeeRecapRows}
                getRowId={(r) => r.employeeId}
                onRowClick={(row) => setDetailEmployee(row)}
                actionBar={
                  canApprove ? (
                    <Button
                      size="sm"
                      disabled={!isOnline || overview.employees.length === 0}
                      onClick={() => openSetStatusModal(undefined, selectedDate)}
                    >
                      <Plus className="mr-1.5 size-4" />
                      {t('attendance.setStatusBtn')}
                    </Button>
                  ) : undefined
                }
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="records">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('attendance.tabRecords')}</CardTitle>
              <CardDescription>{monthLabel}</CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={recordColumns}
                data={monthRecords}
                onRowClick={(row) => setDetailRecord(row)}
                actionBar={
                  canApprove ? (
                    <Button
                      size="sm"
                      disabled={!isOnline || overview.employees.length === 0}
                      onClick={() => openSetStatusModal(undefined, selectedDate)}
                    >
                      <Plus className="mr-1.5 size-4" />
                      {t('attendance.setStatusBtn')}
                    </Button>
                  ) : undefined
                }
              />
            </CardContent>
          </Card>
        </TabsContent>

        {canApprove && (
          <TabsContent value="approvals">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('attendance.tabApprovals')}</CardTitle>
                <CardDescription>{t('attendance.desc')}</CardDescription>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={approvalColumns}
                  data={approvals}
                  onRowClick={(row) => setDetailApproval(row)}
                />
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Set Attendance Status Dialog (HR direct entry for 6 presensi types) */}
      <Dialog open={setStatusOpen} onOpenChange={setSetStatusOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('attendance.setStatusTitle')}</DialogTitle>
            <DialogDescription>{t('attendance.setStatusDesc')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveStatus} className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">{t('attendance.colEmployee')}</Label>
              <Select value={statusEmpId} onValueChange={setStatusEmpId}>
                <SelectTrigger size="sm" className="w-full text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {overview.employees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id} className="text-xs">
                      {emp.name} ({emp.employeeCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label className="text-xs">{t('attendance.colDate')}</Label>
                <Input
                  type="date"
                  required
                  value={statusDate}
                  onChange={(e) => setStatusDate(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{t('common.status')}</Label>
                <Select
                  value={statusValue}
                  onValueChange={(v) => setStatusValue(v as AttendanceStatusType)}
                >
                  <SelectTrigger size="sm" className="w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="present" className="text-xs">{t('attendance.status_present')}</SelectItem>
                    <SelectItem value="late" className="text-xs">{t('attendance.status_late')}</SelectItem>
                    <SelectItem value="permission" className="text-xs">{t('attendance.status_permission')}</SelectItem>
                    <SelectItem value="sick" className="text-xs">{t('attendance.status_sick')}</SelectItem>
                    <SelectItem value="day_off" className="text-xs">{t('attendance.status_day_off')}</SelectItem>
                    <SelectItem value="leave" className="text-xs">{t('attendance.status_leave')}</SelectItem>
                    <SelectItem value="absent" className="text-xs">{t('attendance.status_absent')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('attendance.noteOptional')}</Label>
              <Input
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder={t('attendance.reasonPlaceholder')}
                className="h-8 text-xs"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSetStatusOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={statusSubmitting}>
                {statusSubmitting ? t('common.saving') : t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Per-Employee Monthly Detail Dialog */}
      <Dialog open={Boolean(detailEmployee)} onOpenChange={(o) => !o && setDetailEmployee(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('monitor.employeeDetailTitle')}</DialogTitle>
            <DialogDescription>
              {t('monitor.employeeDetailDesc', {
                name: detailEmployee?.name ?? '',
                month: monthLabel
              })}
            </DialogDescription>
          </DialogHeader>
          {detailEmployee && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-md border p-2">
                  <div className="text-[10px] text-muted-foreground">{t('attendance.status_present')}</div>
                  <div className="font-mono text-sm font-semibold">
                    {detailEmployee.present + detailEmployee.late}
                  </div>
                </div>
                <div className="rounded-md border p-2">
                  <div className="text-[10px] text-muted-foreground">{t('attendance.status_permission')}</div>
                  <div className="font-mono text-sm font-semibold">{detailEmployee.permission}</div>
                </div>
                <div className="rounded-md border p-2">
                  <div className="text-[10px] text-muted-foreground">{t('attendance.status_sick')}</div>
                  <div className="font-mono text-sm font-semibold">{detailEmployee.sick}</div>
                </div>
                <div className="rounded-md border p-2">
                  <div className="text-[10px] text-muted-foreground">{t('attendance.status_day_off')}</div>
                  <div className="font-mono text-sm font-semibold">{detailEmployee.dayOff}</div>
                </div>
                <div className="rounded-md border p-2">
                  <div className="text-[10px] text-muted-foreground">{t('attendance.status_leave')}</div>
                  <div className="font-mono text-sm font-semibold">{detailEmployee.leave}</div>
                </div>
                <div className="rounded-md border p-2">
                  <div className="text-[10px] text-muted-foreground">{t('attendance.status_absent')}</div>
                  <div className="font-mono text-sm font-semibold">{detailEmployee.absent}</div>
                </div>
              </div>
              {detailEmployee.records.length === 0 ? (
                <p className="rounded-lg border border-dashed py-6 text-center text-xs text-muted-foreground">
                  {t('monitor.employeeDetailEmpty')}
                </p>
              ) : (
                <div className="max-h-60 divide-y overflow-y-auto rounded-lg border">
                  {detailEmployee.records.map((rec) => (
                    <div
                      key={rec.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-mono font-medium">{rec.workDate}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {rec.locationName ?? '—'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono">
                          {formatTimeShort(rec.clockInAt)} – {formatTimeShort(rec.clockOutAt)}
                        </div>
                        <Badge
                          variant={rec.status === 'present' ? 'default' : 'outline'}
                          className="text-[10px]"
                        >
                          {statusLabel(rec.status)}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Record Detail Dialog */}
      <Dialog open={Boolean(detailRecord)} onOpenChange={(o) => !o && setDetailRecord(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('attendance.detailRecordTitle')}</DialogTitle>
            <DialogDescription>
              {detailRecord?.employeeName} · {detailRecord?.workDate}
            </DialogDescription>
          </DialogHeader>
          {detailRecord && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><span className="text-muted-foreground">{t('common.status')}:</span> {statusLabel(detailRecord.status)}</div>
                <div><span className="text-muted-foreground">{t('attendance.colDistance')}:</span> {detailRecord.clockInDistanceMeters ?? 0}m</div>
                <div><span className="text-muted-foreground">{t('attendance.colClockIn')}:</span> {formatTimeShort(detailRecord.clockInAt)}</div>
                <div><span className="text-muted-foreground">{t('attendance.colClockOut')}:</span> {formatTimeShort(detailRecord.clockOutAt)}</div>
                <div><span className="text-muted-foreground">QR:</span> {detailRecord.clockInQrVerified ? 'Yes' : 'No'}</div>
                <div><span className="text-muted-foreground">WiFi:</span> {detailRecord.clockInWifiVerified ? 'Yes' : 'No'}</div>
              </div>
              {detailRecord.clockInReason && (
                <div className="rounded-lg border bg-muted/40 p-2.5 text-xs">
                  <div className="text-muted-foreground">{t('attendance.colReason')}</div>
                  <div className="mt-0.5">{detailRecord.clockInReason}</div>
                </div>
              )}
              {detailRecord.clockInPhotoUrl && (
                <img
                  src={detailRecord.clockInPhotoUrl}
                  alt="Selfie"
                  className="max-h-60 w-full rounded-lg border object-contain bg-muted/30"
                />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Approval Detail Dialog */}
      <Dialog open={Boolean(detailApproval)} onOpenChange={(o) => !o && setDetailApproval(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('attendance.detailApprovalTitle')}</DialogTitle>
            <DialogDescription>
              {detailApproval?.employeeName} · {detailApproval?.workDate}
            </DialogDescription>
          </DialogHeader>
          {detailApproval && (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{t('common.status')}</span>
                <Badge variant={detailApproval.status === 'approved' ? 'default' : 'outline'}>
                  {statusLabel(detailApproval.status)}
                </Badge>
              </div>
              <div className="rounded-lg border bg-muted/40 p-2.5 text-xs">
                <div className="text-muted-foreground">{t('attendance.colReason')}</div>
                <div className="mt-0.5">{detailApproval.reason}</div>
              </div>
              {detailApproval.photoUrl && (
                <img
                  src={detailApproval.photoUrl}
                  alt="Evidence"
                  className="max-h-60 w-full rounded-lg border object-contain bg-muted/30"
                />
              )}
              {detailApproval.status === 'pending' && canApprove && (
                <DialogFooter>
                  <Button
                    variant="outline"
                    disabled={!isOnline || decidingId === detailApproval.id}
                    onClick={() => void handleDecideApproval(detailApproval.id, 'rejected')}
                  >
                    {t('attendance.reject')}
                  </Button>
                  <Button
                    disabled={!isOnline || decidingId === detailApproval.id}
                    onClick={() => void handleDecideApproval(detailApproval.id, 'approved')}
                  >
                    {t('attendance.approve')}
                  </Button>
                </DialogFooter>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
