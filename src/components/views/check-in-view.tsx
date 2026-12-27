import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  LocateFixed,
  LogIn,
  LogOut,
  MapPin,
  ShieldCheck,
  Upload,
  Wifi
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
  apiClockAction,
  apiFetchAttendanceOverview,
  type AttendanceOverviewData
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface CheckInViewProps {
  token: string;
  companyId: string;
  isOnline: boolean;
  /** Optional pre-loaded attendance overview (used by Focused Employee View) */
  externalData?: AttendanceOverviewData | null;
  onDataUpdated?: () => Promise<void>;
  /** Optional callback to jump to Locations setup (only shown to users with branches:manage) */
  onOpenLocations?: () => void;
  /** Compact mode without outer page padding (for embedded employee workspace) */
  embedded?: boolean;
}

const EARTH_RADIUS_METERS = 6371000;
function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

function formatTimeShort(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function resizePhotoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read photo'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const maxSide = 512;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function CheckInView({
  token,
  companyId,
  isOnline,
  externalData,
  onDataUpdated,
  onOpenLocations,
  embedded = false
}: CheckInViewProps) {
  const { t, locale } = useI18n();
  const [internalData, setInternalData] = useState<AttendanceOverviewData | null>(null);
  const [loading, setLoading] = useState(externalData === undefined);
  const [now, setNow] = useState(() => new Date());

  const data = externalData !== undefined ? externalData : internalData;

  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [selectedShiftId, setSelectedShiftId] = useState('none');
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'ready' | 'error'>('idle');
  const [showManualCoords, setShowManualCoords] = useState(false);
  const [qrInput, setQrInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Live clock (1s)
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const loadSelf = useCallback(async () => {
    if (externalData !== undefined) return;
    setLoading(true);
    try {
      const next = await apiFetchAttendanceOverview(token, companyId);
      setInternalData(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.loadWorkspaceError'));
    } finally {
      setLoading(false);
    }
  }, [token, companyId, externalData, t]);

  useEffect(() => {
    void loadSelf();
  }, [loadSelf]);

  // Select default location and assigned shift once loaded
  useEffect(() => {
    const locs = data?.locations ?? [];
    if (locs.length > 0 && (!selectedLocationId || !locs.some((l) => l.id === selectedLocationId))) {
      setSelectedLocationId(locs[0]!.id);
    }
    if (data?.assignedShift?.id && selectedShiftId === 'none') {
      setSelectedShiftId(data.assignedShift.id);
    }
  }, [data, selectedLocationId, selectedShiftId]);

  const requestGps = useCallback((silent = false) => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      if (!silent) toast.error(t('attendance.gpsError'));
      return;
    }
    setGpsStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatInput(pos.coords.latitude.toFixed(6));
        setLngInput(pos.coords.longitude.toFixed(6));
        setGpsStatus('ready');
        if (!silent) toast.success(t('attendance.gpsSuccess'));
      },
      () => {
        setGpsStatus('error');
        if (!silent) toast.error(t('attendance.gpsError'));
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [t]);

  // Attempt silent GPS lock on mount
  useEffect(() => {
    requestGps(true);
  }, [requestGps]);

  const selectedLocation = useMemo(
    () => data?.locations.find((l) => l.id === selectedLocationId) ?? null,
    [data, selectedLocationId]
  );

  const selectedShift = useMemo(() => {
    const list = data?.shifts ?? [];
    if (selectedShiftId !== 'none') {
      return list.find((s) => s.id === selectedShiftId) ?? null;
    }
    return list[0] ?? null;
  }, [data, selectedShiftId]);

  const hasCoords =
    latInput.trim() !== '' &&
    lngInput.trim() !== '' &&
    Number.isFinite(Number(latInput)) &&
    Number.isFinite(Number(lngInput));

  const distancePreview = useMemo(() => {
    if (!selectedLocation || !hasCoords) return null;
    const meters = haversineMeters(
      Number(latInput),
      Number(lngInput),
      selectedLocation.latitude,
      selectedLocation.longitude
    );
    return {
      meters,
      withinRadius: meters <= selectedLocation.radiusMeters
    };
  }, [selectedLocation, hasCoords, latInput, lngInput]);

  const isOutsideRadius = distancePreview ? !distancePreview.withinRadius : false;
  const requiresPhotoNow = Boolean(isOutsideRadius || selectedLocation?.requirePhoto);

  async function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizePhotoToDataUrl(file);
      setPhotoDataUrl(dataUrl);
    } catch {
      toast.error(t('employees.photoError'));
    } finally {
      e.target.value = '';
    }
  }

  async function handleCheck(action: 'in' | 'out') {
    if (!selectedLocation) return;
    if (action === 'in' && !hasCoords) {
      toast.error(t('attendance.gpsRequiredError'));
      setShowManualCoords(true);
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClockAction(token, companyId, action, {
        branchLocationId: selectedLocation.id,
        latitude: hasCoords ? Number(latInput) : selectedLocation.latitude,
        longitude: hasCoords ? Number(lngInput) : selectedLocation.longitude,
        shiftId: action === 'in' && selectedShiftId !== 'none' ? selectedShiftId : undefined,
        qrToken: action === 'in' ? qrInput.trim() || undefined : undefined,
        reason: action === 'in' ? reasonInput.trim() || undefined : undefined,
        photoUrl: action === 'in' ? photoDataUrl || undefined : undefined
      });
      if (action === 'in') {
        toast.success(
          res.withinRadius
            ? t('attendance.clockInSuccess', { distance: res.distanceMeters })
            : t('attendance.clockInPending', { distance: res.distanceMeters })
        );
      } else {
        toast.success(t('attendance.clockOutSuccess', { distance: res.distanceMeters }));
      }
      setQrInput('');
      setReasonInput('');
      setPhotoDataUrl('');
      if (onDataUpdated) await onDataUpdated();
      else await loadSelf();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Check action failed');
    } finally {
      setSubmitting(false);
    }
  }

  const timeString = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  const dateString = now.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  if (loading && !data) {
    return (
      <div className={embedded ? 'space-y-4' : 'w-full min-w-0 p-4 lg:p-6 space-y-4'}>
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const locations = data?.locations ?? [];
  const shifts = data?.shifts ?? [];
  const todayAtt = data?.todayAttendance ?? null;
  const isCheckedIn = Boolean(todayAtt?.clockInAt);
  const isCompleted = Boolean(todayAtt?.clockInAt && todayAtt?.clockOutAt);

  return (
    <div className={embedded ? 'space-y-4' : 'w-full min-w-0 p-4 lg:p-6'}>
      <div className={embedded ? 'space-y-4' : 'mx-auto max-w-2xl space-y-4'}>
        {/* Live Clock & Today Status Hero Card */}
        <Card>
          <CardContent className="pt-6 pb-5">
            <div className="flex flex-col items-center text-center space-y-2">
              <Badge variant={isCompleted || isCheckedIn ? 'default' : 'outline'}>
                {!todayAtt
                  ? t('attendance.notClockedIn')
                  : isCompleted
                    ? t('attendance.completed')
                    : todayAtt.status === 'pending_approval'
                      ? t('attendance.pendingApproval')
                      : t('attendance.clockedIn')}
              </Badge>
              <div className="font-mono text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
                {timeString}
              </div>
              <p className="text-xs text-muted-foreground">{dateString}</p>
            </div>

            <div className="mt-5 grid grid-cols-3 divide-x rounded-lg border bg-muted/30 py-2.5 text-center">
              <div className="px-2">
                <div className="text-[11px] text-muted-foreground">{t('attendance.colClockIn')}</div>
                <div className="mt-0.5 font-mono text-sm font-medium">
                  {formatTimeShort(todayAtt?.clockInAt ?? null)}
                </div>
              </div>
              <div className="px-2">
                <div className="text-[11px] text-muted-foreground">{t('attendance.colClockOut')}</div>
                <div className="mt-0.5 font-mono text-sm font-medium">
                  {formatTimeShort(todayAtt?.clockOutAt ?? null)}
                </div>
              </div>
              <div className="px-2">
                <div className="text-[11px] text-muted-foreground">{t('attendance.colDistance')}</div>
                <div className="mt-0.5 font-mono text-sm font-medium">
                  {todayAtt?.clockInDistanceMeters !== null &&
                  todayAtt?.clockInDistanceMeters !== undefined
                    ? `${todayAtt.clockInDistanceMeters}m`
                    : '—'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Check In / Out Form Card (No Map) */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="size-4" />
              {t('attendance.tabClock')}
            </CardTitle>
            <CardDescription>{t('attendance.checkInCardDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {locations.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground space-y-3">
                <p>{t('attendance.noLocationWarning')}</p>
                {onOpenLocations && (
                  <Button size="sm" onClick={onOpenLocations}>
                    <MapPin className="mr-1.5 size-4" />
                    {t('attendance.addLocation')}
                  </Button>
                )}
              </div>
            ) : isCompleted ? (
              <div className="flex flex-col items-center gap-2 rounded-lg border bg-muted/30 py-6 text-center">
                <CheckCircle2 className="size-6" />
                <div className="text-sm font-medium">{t('attendance.completedTodayTitle')}</div>
                <p className="text-xs text-muted-foreground">
                  {t('attendance.completedTodayDesc', {
                    inTime: formatTimeShort(todayAtt?.clockInAt ?? null),
                    outTime: formatTimeShort(todayAtt?.clockOutAt ?? null)
                  })}
                </p>
              </div>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>{t('attendance.selectLocation')}</Label>
                    <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {locations.map((loc) => (
                          <SelectItem key={loc.id} value={loc.id}>
                            {loc.name} ({loc.radiusMeters}m)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('attendance.selectShift')}</Label>
                    <Select value={selectedShiftId} onValueChange={setSelectedShiftId}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{t('attendance.noShift')}</SelectItem>
                        {shifts.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name} ({s.startTime}–{s.endTime})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {selectedShift && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                    {selectedShift.timeMode === 'flexible' ? (
                      <span>
                        {t('attendance.timeModeFlexible')}:{' '}
                        <span className="font-mono font-medium text-foreground">
                          {t('attendance.targetHoursUnit', {
                            hours: Math.round((selectedShift.targetWorkMinutes / 60) * 10) / 10
                          })}
                        </span>
                      </span>
                    ) : (
                      <span>
                        {t('attendance.checkInWindow')}:{' '}
                        <span className="font-mono font-medium text-foreground">
                          {selectedShift.checkInOpenTime && selectedShift.checkInCloseTime
                            ? `${selectedShift.checkInOpenTime} – ${selectedShift.checkInCloseTime}`
                            : selectedShift.startTime}
                        </span>{' '}
                        ({t('attendance.startTime')}{' '}
                        <span className="font-mono text-foreground">{selectedShift.startTime}</span>)
                      </span>
                    )}
                    <span>
                      {selectedShift.dayMode === 'flexible' ? (
                        <span className="font-mono font-medium text-foreground">
                          {t('attendance.targetDaysUnit', { count: selectedShift.targetDaysPerWeek })}
                        </span>
                      ) : (
                        <>
                          {t('attendance.endTime')}:{' '}
                          <span className="font-mono font-medium text-foreground">
                            {selectedShift.endTime}
                            {selectedShift.isOvernight ? ` ${t('attendance.nextDayBadge')}` : ''}
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                )}

                {/* GPS Status Bar (Clean, No Map) */}
                <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <LocateFixed className="size-3.5 text-muted-foreground" />
                      {gpsStatus === 'locating' ? (
                        <span className="text-muted-foreground">{t('attendance.gpsLocating')}</span>
                      ) : distancePreview ? (
                        <>
                          <span className="font-mono font-medium">{distancePreview.meters}m</span>
                          <Badge variant={distancePreview.withinRadius ? 'default' : 'outline'}>
                            {distancePreview.withinRadius
                              ? t('attendance.withinRadius')
                              : t('attendance.outsideRadius')}
                          </Badge>
                        </>
                      ) : (
                        <span className="text-muted-foreground">{t('attendance.gpsNotReady')}</span>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 px-2.5 text-xs"
                      onClick={() => requestGps(false)}
                    >
                      <LocateFixed className="mr-1.5 size-3" />
                      {t('attendance.useMyGps')}
                    </Button>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setShowManualCoords((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      {showManualCoords ? (
                        <ChevronUp className="size-3" />
                      ) : (
                        <ChevronDown className="size-3" />
                      )}
                      {t('attendance.manualCoordsToggle')}
                    </button>
                    {showManualCoords && (
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label className="text-[11px]">{t('attendance.latitude')}</Label>
                          <Input
                            value={latInput}
                            onChange={(e) => setLatInput(e.target.value)}
                            placeholder="-6.200000"
                            className="h-8 font-mono text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px]">{t('attendance.longitude')}</Label>
                          <Input
                            value={lngInput}
                            onChange={(e) => setLngInput(e.target.value)}
                            placeholder="106.800000"
                            className="h-8 font-mono text-xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {isCheckedIn ? (
                  <p className="text-xs text-muted-foreground">
                    {t('attendance.checkOutNoRadiusNote')}
                  </p>
                ) : (
                  <>
                    {selectedLocation?.requireQr && selectedLocation?.requireWifi && (
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <ShieldCheck className="size-3.5 shrink-0" />
                        {t('attendance.bothRuleNotice')}
                      </p>
                    )}

                    {selectedLocation?.requireQr && (
                      <div className="space-y-1.5">
                        <Label>{t('attendance.qrTokenLabel')}</Label>
                        <Input
                          value={qrInput}
                          onChange={(e) => setQrInput(e.target.value.toUpperCase())}
                          placeholder={t('attendance.qrTokenPlaceholder')}
                          className="font-mono uppercase"
                        />
                      </div>
                    )}

                    {selectedLocation?.requireWifi && !selectedLocation?.requireQr && (
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Wifi className="size-3.5 shrink-0" />
                        {t('attendance.wifiNotice')}
                      </p>
                    )}

                    {(isOutsideRadius || requiresPhotoNow) && (
                      <div className="space-y-3 rounded-lg border p-3">
                        {isOutsideRadius && (
                          <div className="space-y-1.5">
                            <Label>
                              {t('attendance.reasonLabel')} *
                              <span className="ml-2 text-xs font-normal text-muted-foreground">
                                {t('attendance.reasonRequiredNote')}
                              </span>
                            </Label>
                            <Input
                              value={reasonInput}
                              onChange={(e) => setReasonInput(e.target.value)}
                              placeholder={t('attendance.reasonPlaceholder')}
                            />
                          </div>
                        )}
                        <div className="space-y-1.5">
                          <Label>
                            {t('attendance.photoLabel')} *
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                              {t('attendance.photoRequiredNote')}
                            </span>
                          </Label>
                          <div className="flex items-center gap-3">
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              capture="user"
                              className="hidden"
                              onChange={handlePhotoChange}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => fileInputRef.current?.click()}
                            >
                              <Upload className="mr-1.5 size-3.5" />
                              {t('attendance.photoUpload')}
                            </Button>
                            {photoDataUrl && (
                              <img
                                src={photoDataUrl}
                                alt="Preview"
                                className="size-10 rounded-md border object-cover"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Single Prominent Primary Action */}
                <div className="pt-1">
                  {!isCheckedIn ? (
                    <Button
                      size="lg"
                      className="w-full"
                      disabled={!isOnline || submitting}
                      onClick={() => void handleCheck('in')}
                    >
                      {requiresPhotoNow ? (
                        <Camera className="mr-2 size-4" />
                      ) : (
                        <LogIn className="mr-2 size-4" />
                      )}
                      {t('attendance.clockInBtn')}
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      variant="default"
                      className="w-full"
                      disabled={!isOnline || submitting}
                      onClick={() => void handleCheck('out')}
                    >
                      <LogOut className="mr-2 size-4" />
                      {t('attendance.clockOutBtn')}
                    </Button>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
