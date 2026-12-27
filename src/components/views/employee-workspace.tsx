import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ChevronsUpDown,
  Eye,
  Languages,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  WifiOff
} from 'lucide-react';
import { toast } from 'sonner';
import { QuberaLogo } from '@/components/qubera-logo';
import { useTheme } from '@/components/ThemeProvider';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AccountView } from '@/components/views/account-view';
import { CheckInView } from '@/components/views/check-in-view';
import { PersonalOverviewView } from '@/components/views/personal-overview-view';
import {
  apiFetchAttendanceOverview,
  type AttendanceApprovalItem,
  type AttendanceOverviewData,
  type AttendanceRecordItem,
  type SessionData,
  type TenantOverviewData
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface EmployeeWorkspaceProps {
  session: SessionData;
  overview: TenantOverviewData;
  isOnline: boolean;
  onSwitchCompany: (companyId: string) => void;
  onLogout: () => void;
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function formatTimeShort(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

const recordCol = createDataTableColumnHelper<AttendanceRecordItem>();
const approvalCol = createDataTableColumnHelper<AttendanceApprovalItem>();

export function EmployeeWorkspace({
  session,
  overview,
  isOnline,
  onSwitchCompany,
  onLogout
}: EmployeeWorkspaceProps) {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale, t } = useI18n();
  const [activeTab, setActiveTab] = useState('overview');
  const [attendance, setAttendance] = useState<AttendanceOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailRecord, setDetailRecord] = useState<AttendanceRecordItem | null>(null);
  const [detailApproval, setDetailApproval] = useState<AttendanceApprovalItem | null>(null);

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const next = await apiFetchAttendanceOverview(session.token, overview.company.id);
      setAttendance(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.loadWorkspaceError'));
    } finally {
      setLoading(false);
    }
  }, [session.token, overview.company.id, t]);

  useEffect(() => {
    void loadAttendance();
  }, [loadAttendance]);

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
      approvalCol.accessor('reason', {
        id: 'reason',
        meta: { label: t('attendance.colReason'), className: 'text-xs max-w-[200px] truncate' },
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

  const pendingCount = (attendance?.approvals ?? []).filter((a) => a.status === 'pending').length;

  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col">
      {/* Minimalist Employee Top Bar (No Admin Sidebar) */}
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-primary flex size-7 shrink-0 items-center justify-center rounded-md p-1">
              <QuberaLogo inverted className="size-full" />
            </div>
            {session.companies.length > 1 ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 gap-1.5 px-2 text-sm font-medium">
                    <span className="truncate max-w-[140px] sm:max-w-[200px]">{overview.company.name}</span>
                    <ChevronsUpDown className="size-3.5 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                    {t('nav.companiesHeader')}
                  </DropdownMenuLabel>
                  {session.companies.map((c) => (
                    <DropdownMenuItem
                      key={c.companyId}
                      onClick={() => onSwitchCompany(c.companyId)}
                      className="cursor-pointer gap-2"
                    >
                      <Building2 className="size-3.5" />
                      <span className="truncate">{c.companyName}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <span className="truncate text-sm font-medium">{overview.company.name}</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {!isOnline && (
              <Badge variant="outline" className="gap-1 text-[11px] text-muted-foreground">
                <WifiOff className="size-3" />
                <span className="hidden sm:inline">{t('common.offlineReadOnly')}</span>
              </Badge>
            )}
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8"
              disabled={!isOnline || loading}
              onClick={() => void loadAttendance()}
              aria-label={t('common.refresh')}
            >
              <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8"
              onClick={toggleTheme}
              aria-label={t('common.toggleTheme')}
            >
              {theme === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="ghost" size="icon" className="size-8 rounded-full">
                  <Avatar className="size-7">
                    <AvatarFallback className="bg-secondary text-[11px] font-medium">
                      {initialsOf(session.user.name)}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="font-normal">
                  <div className="text-sm font-medium truncate">{session.user.name}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    @{session.user.username}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => setLocale(locale === 'en' ? 'id' : 'en')}
                  className="cursor-pointer justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Languages className="size-4" />
                    {t('common.language')}
                  </span>
                  <span className="font-mono text-xs uppercase text-muted-foreground">{locale}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={onLogout}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="size-4" />
                  <span>{t('nav.logoutClearCache')}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Focused Centered Mobile-First Body */}
      <main className="mx-auto w-full max-w-3xl flex-1 p-4 sm:p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-fit">
            <TabsTrigger value="overview">{t('nav.overview')}</TabsTrigger>
            <TabsTrigger value="check-in">{t('attendance.tabClock')}</TabsTrigger>
            <TabsTrigger value="history">{t('attendance.tabMyHistory')}</TabsTrigger>
            <TabsTrigger value="approvals">
              {t('attendance.tabMyApprovals')}
              {pendingCount > 0 ? ` (${pendingCount})` : ''}
            </TabsTrigger>
            <TabsTrigger value="account">{t('account.navAccount')}</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <PersonalOverviewView
              session={session}
              companyId={overview.company.id}
              companyName={overview.company.name}
              onGoToAttendance={() => setActiveTab('check-in')}
              externalData={attendance}
              embedded
            />
          </TabsContent>

          <TabsContent value="check-in">
            <CheckInView
              token={session.token}
              companyId={overview.company.id}
              isOnline={isOnline}
              externalData={attendance}
              onDataUpdated={loadAttendance}
              embedded
            />
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('attendance.tabMyHistory')}</CardTitle>
                <CardDescription>{overview.company.name}</CardDescription>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={recordColumns}
                  data={attendance?.records ?? []}
                  onRowClick={(row) => setDetailRecord(row)}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="approvals">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('attendance.tabMyApprovals')}</CardTitle>
                <CardDescription>{overview.company.name}</CardDescription>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={approvalColumns}
                  data={attendance?.approvals ?? []}
                  onRowClick={(row) => setDetailApproval(row)}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="account">
            <div className="-m-4 lg:-m-6">
              <AccountView session={session} overview={overview} />
            </div>
          </TabsContent>
        </Tabs>
      </main>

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
