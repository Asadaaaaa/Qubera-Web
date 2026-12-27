import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CalendarCheck2, Clock, FileClock, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  apiFetchAttendanceOverview,
  type AttendanceOverviewData,
  type SessionData
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface PersonalOverviewViewProps {
  session: SessionData;
  companyId: string;
  companyName: string;
  onGoToAttendance: () => void;
  externalData?: AttendanceOverviewData | null;
  embedded?: boolean;
}

function formatTimeShort(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function PersonalOverviewView({
  session,
  companyId,
  companyName,
  onGoToAttendance,
  externalData,
  embedded = false
}: PersonalOverviewViewProps) {
  const { t, locale } = useI18n();
  const [internalData, setInternalData] = useState<AttendanceOverviewData | null>(null);
  const [loading, setLoading] = useState(externalData === undefined);
  const [now, setNow] = useState(() => new Date());

  const data = externalData !== undefined ? externalData : internalData;

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const loadSelf = useCallback(async () => {
    if (externalData !== undefined) return;
    setLoading(true);
    try {
      const next = await apiFetchAttendanceOverview(session.token, companyId);
      setInternalData(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.loadWorkspaceError'));
    } finally {
      setLoading(false);
    }
  }, [session.token, companyId, externalData, t]);

  useEffect(() => {
    void loadSelf();
  }, [loadSelf]);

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

  if (loading && !data) {
    return (
      <div className={embedded ? 'space-y-4' : 'w-full min-w-0 p-4 lg:p-6 space-y-4'}>
        <Skeleton className="h-28 w-full rounded-xl" />
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const username = session.user.username;
  const myRecords = (data?.records ?? []).filter((r) => r.employeeUsername === username);
  const myApprovals = (data?.approvals ?? []).filter((a) => a.employeeUsername === username);
  const todayAtt = data?.todayAttendance ?? null;
  const isCheckedIn = Boolean(todayAtt?.clockInAt);
  const isCompleted = Boolean(todayAtt?.clockInAt && todayAtt?.clockOutAt);

  const monthPrefix = (data?.today ?? new Date().toISOString().slice(0, 10)).slice(0, 7);
  const presentThisMonth = myRecords.filter(
    (r) => r.workDate.startsWith(monthPrefix) && (r.status === 'present' || r.status === 'late')
  ).length;
  const pendingMyApprovals = myApprovals.filter((a) => a.status === 'pending').length;

  const timeString = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const dateString = now.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className={embedded ? 'space-y-4' : 'w-full min-w-0 p-4 lg:p-6 space-y-6'}>
      {/* Welcome + Today Quick Status */}
      <Card>
        <CardContent className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold tracking-tight">
                {t('personal.welcome', { name: session.user.name })}
              </h2>
              <Badge variant={isCompleted || isCheckedIn ? 'default' : 'outline'}>
                {!todayAtt
                  ? t('attendance.notClockedIn')
                  : isCompleted
                    ? t('attendance.completed')
                    : todayAtt.status === 'pending_approval'
                      ? t('attendance.pendingApproval')
                      : t('attendance.clockedIn')}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {companyName} · {dateString} · <span className="font-mono">{timeString}</span>
            </p>
          </div>
          <Button size="sm" onClick={onGoToAttendance} className="w-full sm:w-auto">
            <Clock className="mr-1.5 size-4" />
            {!isCheckedIn
              ? t('attendance.clockInBtn')
              : !isCompleted
                ? t('attendance.clockOutBtn')
                : t('personal.openAttendance')}
            <ArrowRight className="ml-1.5 size-3.5" />
          </Button>
        </CardContent>
      </Card>

      {/* Compact 2-col mobile / 4-col desktop KPIs */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Card className="py-3.5">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">{t('attendance.colClockIn')}</CardDescription>
            <CardTitle className="font-mono text-xl font-semibold tabular-nums">
              {formatTimeShort(todayAtt?.clockInAt ?? null)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-3.5">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">{t('attendance.colClockOut')}</CardDescription>
            <CardTitle className="font-mono text-xl font-semibold tabular-nums">
              {formatTimeShort(todayAtt?.clockOutAt ?? null)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-3.5">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">{t('personal.kpiPresentMonth')}</CardDescription>
            <CardTitle className="text-xl font-semibold tabular-nums">{presentThisMonth}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-3.5">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">{t('personal.kpiMyPending')}</CardDescription>
            <CardTitle className="text-xl font-semibold tabular-nums">{pendingMyApprovals}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Recent Personal Activity */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarCheck2 className="size-4" />
              {t('personal.recentTitle')}
            </CardTitle>
            <CardDescription>{t('personal.recentDesc')}</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={onGoToAttendance}>
            {t('personal.viewAll')}
          </Button>
        </CardHeader>
        <CardContent>
          {myRecords.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
              <FileClock className="size-5 opacity-60" />
              <p>{t('personal.recentEmpty')}</p>
            </div>
          ) : (
            <div className="divide-y rounded-lg border">
              {myRecords.slice(0, 5).map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="font-mono font-medium">{rec.workDate}</div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="size-3" />
                      <span>{rec.locationName ?? '—'}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-muted-foreground">
                      {formatTimeShort(rec.clockInAt)} – {formatTimeShort(rec.clockOutAt)}
                    </span>
                    <Badge variant={rec.status === 'present' ? 'default' : 'outline'} className="text-[10px]">
                      {statusLabel(rec.status)}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
