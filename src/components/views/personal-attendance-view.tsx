import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Eye, Plus } from 'lucide-react';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckInView } from '@/components/views/check-in-view';
import {
  apiFetchAttendanceOverview,
  apiSubmitLeaveRequest,
  type AttendanceApprovalItem,
  type AttendanceOverviewData,
  type AttendanceRecordItem,
  type SessionData
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface PersonalAttendanceViewProps {
  session: SessionData;
  companyId: string;
  companyName: string;
  isOnline: boolean;
  onOpenSettings?: () => void;
}

function formatTimeShort(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

const recordCol = createDataTableColumnHelper<AttendanceRecordItem>();
const approvalCol = createDataTableColumnHelper<AttendanceApprovalItem>();

export function PersonalAttendanceView({
  session,
  companyId,
  companyName,
  isOnline,
  onOpenSettings
}: PersonalAttendanceViewProps) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState('check-in');
  const [data, setData] = useState<AttendanceOverviewData | null>(null);
  const [detailRecord, setDetailRecord] = useState<AttendanceRecordItem | null>(null);
  const [detailApproval, setDetailApproval] = useState<AttendanceApprovalItem | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestDate, setRequestDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [requestType, setRequestType] = useState<'permission' | 'sick' | 'leave'>('permission');
  const [requestReason, setRequestReason] = useState('');
  const [requestSubmitting, setRequestSubmitting] = useState(false);

  async function handleSubmitRequest(e: FormEvent) {
    e.preventDefault();
    setRequestSubmitting(true);
    try {
      await apiSubmitLeaveRequest(session.token, companyId, {
        workDate: requestDate,
        type: requestType,
        reason: requestReason.trim()
      });
      toast.success(t('attendance.submitRequestSent'));
      setRequestOpen(false);
      setRequestReason('');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit request');
    } finally {
      setRequestSubmitting(false);
    }
  }

  const loadData = useCallback(async () => {
    try {
      const next = await apiFetchAttendanceOverview(session.token, companyId);
      setData(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.loadWorkspaceError'));
    }
  }, [session.token, companyId, t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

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

  const myRecords = useMemo(
    () => (data?.records ?? []).filter((r) => r.employeeUsername === session.user.username),
    [data, session.user.username]
  );

  const myApprovals = useMemo(
    () => (data?.approvals ?? []).filter((a) => a.employeeUsername === session.user.username),
    [data, session.user.username]
  );

  const pendingCount = myApprovals.filter((a) => a.status === 'pending').length;

  const recordColumns = useMemo<Array<DataTableColumnDef<AttendanceRecordItem>>>(
    () => [
      recordCol.accessor('workDate', {
        id: 'workDate',
        meta: { label: t('attendance.colDate'), className: 'font-mono text-xs' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.colDate')} />,
        cell: (info) => info.getValue()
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
      recordCol.accessor((row) => row.clockInDistanceMeters ?? 0, {
        id: 'distance',
        meta: { label: t('attendance.colDistance'), className: 'font-mono text-xs' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.colDistance')} />,
        cell: ({ row }) =>
          row.original.clockInDistanceMeters !== null ? `${row.original.clockInDistanceMeters}m` : '—'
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
        meta: { label: t('common.actions'), headerClassName: 'text-right w-[60px]', className: 'text-right' },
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
        meta: { label: t('common.actions'), headerClassName: 'text-right w-[60px]', className: 'text-right' },
        header: () => <span>{t('common.actions')}</span>,
        cell: ({ row }) => (
          <DataTableRowActions
            actions={[
              {
                id: 'view',
                label: t('attendance.viewDetails'),
                icon: <Eye className="size-3.5" />,
                onSelect: () => setDetailApproval(row.original)
              }
            ]}
          />
        )
      })
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t]
  );

  return (
    <div className="w-full min-w-0 p-4 lg:p-6 space-y-4">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-fit">
          <TabsTrigger value="check-in">{t('attendance.tabClock')}</TabsTrigger>
          <TabsTrigger value="history">{t('attendance.tabMyHistory')}</TabsTrigger>
          <TabsTrigger value="approvals">
            {t('attendance.tabMyApprovals')}
            {pendingCount > 0 ? ` (${pendingCount})` : ''}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="check-in">
          <div className="mx-auto max-w-2xl">
            <CheckInView
              token={session.token}
              companyId={companyId}
              isOnline={isOnline}
              externalData={data}
              onDataUpdated={loadData}
              onOpenLocations={onOpenSettings}
              embedded
            />
          </div>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('attendance.tabMyHistory')}</CardTitle>
              <CardDescription>{companyName}</CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={recordColumns}
                data={myRecords}
                onRowClick={(row) => setDetailRecord(row)}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="approvals">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('attendance.tabMyApprovals')}</CardTitle>
              <CardDescription>{companyName}</CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={approvalColumns}
                data={myApprovals}
                onRowClick={(row) => setDetailApproval(row)}
                actionBar={
                  <Button
                    size="sm"
                    disabled={!isOnline}
                    onClick={() => {
                      setRequestDate(data?.today ?? new Date().toISOString().slice(0, 10));
                      setRequestOpen(true);
                    }}
                  >
                    <Plus className="mr-1.5 size-4" />
                    {t('attendance.submitRequestBtn')}
                  </Button>
                }
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Record Detail Dialog */}
      <Dialog open={Boolean(detailRecord)} onOpenChange={(o) => !o && setDetailRecord(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('attendance.detailRecordTitle')}</DialogTitle>
            <DialogDescription>
              {detailRecord?.locationName ?? '—'} · {detailRecord?.workDate}
            </DialogDescription>
          </DialogHeader>
          {detailRecord && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><span className="text-muted-foreground">{t('common.status')}:</span> {statusLabel(detailRecord.status)}</div>
                <div><span className="text-muted-foreground">{t('attendance.colDistance')}:</span> {detailRecord.clockInDistanceMeters ?? 0}m</div>
                <div><span className="text-muted-foreground">{t('attendance.colClockIn')}:</span> {formatTimeShort(detailRecord.clockInAt)}</div>
                <div><span className="text-muted-foreground">{t('attendance.colClockOut')}:</span> {formatTimeShort(detailRecord.clockOutAt)}</div>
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

      {/* Submit Request Dialog (Izin / Sakit / Cuti) */}
      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('attendance.submitRequestTitle')}</DialogTitle>
            <DialogDescription>{t('attendance.submitRequestDesc')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitRequest} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label className="text-xs">{t('attendance.colDate')}</Label>
                <Input
                  type="date"
                  required
                  value={requestDate}
                  onChange={(e) => setRequestDate(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{t('attendance.requestTypeLabel')}</Label>
                <Select
                  value={requestType}
                  onValueChange={(v) => setRequestType(v as 'permission' | 'sick' | 'leave')}
                >
                  <SelectTrigger size="sm" className="w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="permission" className="text-xs">
                      {t('attendance.status_permission')}
                    </SelectItem>
                    <SelectItem value="sick" className="text-xs">
                      {t('attendance.status_sick')}
                    </SelectItem>
                    <SelectItem value="leave" className="text-xs">
                      {t('attendance.status_leave')}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('attendance.reasonLabel')} *</Label>
              <Input
                required
                minLength={3}
                value={requestReason}
                onChange={(e) => setRequestReason(e.target.value)}
                placeholder={t('attendance.reasonPlaceholder')}
                className="h-8 text-xs"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRequestOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={requestSubmitting}>
                {requestSubmitting ? t('common.saving') : t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Approval Detail Dialog */}
      <Dialog open={Boolean(detailApproval)} onOpenChange={(o) => !o && setDetailApproval(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('attendance.detailApprovalTitle')}</DialogTitle>
            <DialogDescription>{detailApproval?.workDate}</DialogDescription>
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
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
