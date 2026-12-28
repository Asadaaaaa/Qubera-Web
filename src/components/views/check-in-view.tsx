import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  LogIn,
  LogOut,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Upload,
  Wifi
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { LocationMap } from '@/components/ui/location-map';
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
  externalData?: AttendanceOverviewData | null;
  onDataUpdated?: () => Promise<void>;
  onOpenLocations?: () => void;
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
  const { t } = useI18n();
  const [internalData, setInternalData] = useState<AttendanceOverviewData | null>(null);
  const [loading, setLoading] = useState(externalData === undefined);

  const data = externalData !== undefined ? externalData : internalData;

  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [selectedShiftId, setSelectedShiftId] = useState('none');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsState, setGpsState] = useState<'locating' | 'ready' | 'error'>('locating');
  const [qrInput, setQrInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Modals
  const [distanceModalOpen, setDistanceModalOpen] = useState(false);
  const [outOfRangeOpen, setOutOfRangeOpen] = useState(false);
  const [cameraError, setCameraError] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const locatingRef = useRef(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      setCameraError(true);
    }
  }, [stopCamera]);

  // Start/stop camera automatically with Out-of-Range modal
  useEffect(() => {
    if (outOfRangeOpen && !photoDataUrl) {
      void startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [outOfRangeOpen, photoDataUrl, startCamera, stopCamera]);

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

  // Auto-fetch user GPS immediately on mount and poll every 3 seconds
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsState('error');
      return;
    }

    let cancelled = false;
    const pollGps = () => {
      if (locatingRef.current) return;
      locatingRef.current = true;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          locatingRef.current = false;
          if (cancelled) return;
          setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setGpsState('ready');
        },
        () => {
          locatingRef.current = false;
          if (cancelled) return;
          setGpsState((prev) => (prev === 'ready' ? 'ready' : 'error'));
        },
        { enableHighAccuracy: true, timeout: 2500, maximumAge: 1000 }
      );
    };

    pollGps();
    const timer = window.setInterval(pollGps, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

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

  const distancePreview = useMemo(() => {
    if (!selectedLocation || !coords) return null;
    const meters = haversineMeters(
      coords.lat,
      coords.lng,
      selectedLocation.latitude,
      selectedLocation.longitude
    );
    return {
      meters,
      withinRadius: meters <= selectedLocation.radiusMeters
    };
  }, [selectedLocation, coords]);

  const isOutsideRadius = distancePreview ? !distancePreview.withinRadius : false;
  const requiresModalForCheckIn = Boolean(isOutsideRadius || selectedLocation?.requirePhoto);

  function captureFromCamera() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      toast.error(t('attendance.cameraStartError'));
      return;
    }
    const maxSide = 512;
    const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    setPhotoDataUrl(canvas.toDataURL('image/jpeg', 0.82));
    stopCamera();
  }

  async function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizePhotoToDataUrl(file);
      setPhotoDataUrl(dataUrl);
      stopCamera();
    } catch {
      toast.error(t('employees.photoError'));
    } finally {
      e.target.value = '';
    }
  }

  async function submitCheckAction(action: 'in' | 'out') {
    if (!selectedLocation) return;
    if (action === 'in' && !coords) {
      toast.error(t('attendance.gpsRequiredError'));
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClockAction(token, companyId, action, {
        branchLocationId: selectedLocation.id,
        latitude: coords ? coords.lat : selectedLocation.latitude,
        longitude: coords ? coords.lng : selectedLocation.longitude,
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
      setOutOfRangeOpen(false);
      stopCamera();
      if (onDataUpdated) await onDataUpdated();
      else await loadSelf();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Check action failed');
    } finally {
      setSubmitting(false);
    }
  }

  function handleCheckInClick() {
    if (!selectedLocation || !coords) {
      toast.error(t('attendance.gpsRequiredError'));
      return;
    }
    if (requiresModalForCheckIn) {
      setReasonInput('');
      setPhotoDataUrl('');
      setOutOfRangeOpen(true);
      return;
    }
    void submitCheckAction('in');
  }

  if (loading && !data) {
    return (
      <div className={embedded ? '' : 'w-full min-w-0 p-4 lg:p-6'}>
        <Skeleton className="h-56 w-full rounded-xl" />
      </div>
    );
  }

  const locations = data?.locations ?? [];
  const shifts = data?.shifts ?? [];
  const todayAtt = data?.todayAttendance ?? null;
  const isCheckedIn = Boolean(todayAtt?.clockInAt);
  const isCompleted = Boolean(todayAtt?.clockInAt && todayAtt?.clockOutAt);

  const checkInWindowText = !selectedShift
    ? '—'
    : selectedShift.timeMode === 'flexible'
      ? t('attendance.targetHoursUnit', {
          hours: Math.round((selectedShift.targetWorkMinutes / 60) * 10) / 10
        })
      : selectedShift.checkInOpenTime && selectedShift.checkInCloseTime
        ? `${selectedShift.checkInOpenTime} – ${selectedShift.checkInCloseTime}`
        : selectedShift.startTime;

  const checkOutTimeText = !selectedShift
    ? '—'
    : selectedShift.dayMode === 'flexible' && selectedShift.timeMode === 'flexible'
      ? t('attendance.targetDaysUnit', { count: selectedShift.targetDaysPerWeek })
      : `${selectedShift.endTime}${selectedShift.isOvernight ? ` ${t('attendance.nextDayBadge')}` : ''}`;

  return (
    <div className={embedded ? '' : 'w-full min-w-0 p-4 lg:p-6'}>
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
          <div className="space-y-1">
            <CardTitle className="text-base">{t('attendance.tabClock')}</CardTitle>
            <CardDescription>{t('attendance.checkInCardDesc')}</CardDescription>
          </div>
          <Badge variant={isCompleted || isCheckedIn ? 'default' : 'outline'} className="shrink-0">
            {!todayAtt
              ? t('attendance.notClockedIn')
              : isCompleted
                ? t('attendance.completed')
                : todayAtt.status === 'pending_approval'
                  ? t('attendance.pendingApproval')
                  : t('attendance.clockedIn')}
          </Badge>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Distance (with Detail modal button), Check-In Window, and Check-Out Time */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="rounded-lg border bg-muted/30 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">
                  {t('attendance.distanceLabel')}
                </span>
                {selectedLocation && coords && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-5 px-1.5 text-[11px] font-medium underline-offset-2 hover:underline"
                    onClick={() => setDistanceModalOpen(true)}
                  >
                    {t('attendance.distanceDetailBtn')}
                  </Button>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {distancePreview ? (
                  <>
                    <span className="font-mono text-sm font-semibold tabular-nums">
                      {distancePreview.meters}m
                    </span>
                    <Badge
                      variant={distancePreview.withinRadius ? 'default' : 'outline'}
                      className="text-[10px]"
                    >
                      {distancePreview.withinRadius
                        ? t('attendance.withinRadius')
                        : t('attendance.outsideRadius')}
                    </Badge>
                  </>
                ) : gpsState === 'error' ? (
                  <span className="text-xs text-muted-foreground">{t('attendance.gpsNotReady')}</span>
                ) : (
                  <span className="text-xs text-muted-foreground">{t('attendance.gpsLocating')}</span>
                )}
              </div>
            </div>

            <div className="rounded-lg border bg-muted/30 px-3 py-2.5">
              <div className="text-[11px] text-muted-foreground">
                {t('attendance.checkInWindow')}
              </div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
                {checkInWindowText}
              </div>
            </div>

            <div className="rounded-lg border bg-muted/30 px-3 py-2.5">
              <div className="text-[11px] text-muted-foreground">{t('attendance.endTime')}</div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums">
                {checkOutTimeText}
              </div>
            </div>
          </div>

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
                  <Label className="text-xs">{t('attendance.selectLocation')}</Label>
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
                  <Label className="text-xs">{t('attendance.selectShift')}</Label>
                  <Select value={selectedShiftId} onValueChange={setSelectedShiftId}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t('attendance.noShift')}</SelectItem>
                      {shifts.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {isCheckedIn ? (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    {t('attendance.colClockIn')}:{' '}
                    <span className="font-mono font-medium text-foreground">
                      {formatTimeShort(todayAtt?.clockInAt ?? null)}
                    </span>
                  </span>
                  <span>{t('attendance.checkOutNoRadiusNote')}</span>
                </div>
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
                      <Label className="text-xs">{t('attendance.qrTokenLabel')}</Label>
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
                </>
              )}

              {/* Primary Check In / Out CTA — no inline reason/photo */}
              {!isCheckedIn ? (
                <Button
                  size="lg"
                  className="w-full"
                  disabled={!isOnline || submitting || !coords}
                  onClick={handleCheckInClick}
                >
                  <LogIn className="mr-2 size-4" />
                  {t('attendance.clockInBtn')}
                </Button>
              ) : (
                <Button
                  size="lg"
                  variant="default"
                  className="w-full"
                  disabled={!isOnline || submitting}
                  onClick={() => void submitCheckAction('out')}
                >
                  <LogOut className="mr-2 size-4" />
                  {t('attendance.clockOutBtn')}
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Distance Detail Map Modal */}
      <Dialog open={distanceModalOpen} onOpenChange={setDistanceModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('attendance.distanceDetailTitle')}</DialogTitle>
            <DialogDescription>{t('attendance.distanceDetailDesc')}</DialogDescription>
          </DialogHeader>
          {selectedLocation && coords && (
            <div className="space-y-3">
              <LocationMap
                latitude={selectedLocation.latitude}
                longitude={selectedLocation.longitude}
                radiusMeters={selectedLocation.radiusMeters}
                userLocation={{ lat: coords.lat, lng: coords.lng }}
                withinRadius={distancePreview?.withinRadius ?? true}
                interactive={false}
                className="h-60"
              />
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-md border p-2">
                  <div className="text-[10px] text-muted-foreground">
                    {t('attendance.colLocation')}
                  </div>
                  <div className="mt-0.5 truncate font-medium">{selectedLocation.name}</div>
                </div>
                <div className="rounded-md border p-2">
                  <div className="text-[10px] text-muted-foreground">
                    {t('attendance.radiusMeters')}
                  </div>
                  <div className="mt-0.5 font-mono font-semibold">
                    {selectedLocation.radiusMeters}m
                  </div>
                </div>
                <div className="rounded-md border p-2">
                  <div className="text-[10px] text-muted-foreground">
                    {t('attendance.distanceLabel')}
                  </div>
                  <div className="mt-0.5 font-mono font-semibold">
                    {distancePreview?.meters ?? 0}m
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Out of Range Modal (Live Camera Selfie + Reason + Check In / Cancel) */}
      <Dialog
        open={outOfRangeOpen}
        onOpenChange={(open) => {
          if (!open) {
            stopCamera();
            setOutOfRangeOpen(false);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('attendance.outOfRangeTitle')}</DialogTitle>
            <DialogDescription>
              {t('attendance.outOfRangeDesc', {
                distance: distancePreview?.meters ?? 0,
                location: selectedLocation?.name ?? '',
                radius: selectedLocation?.radiusMeters ?? 0
              })}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {/* Live Camera / Captured Photo */}
            <div className="space-y-2">
              <Label className="text-xs">{t('attendance.photoLabel')} *</Label>
              <div className="relative overflow-hidden rounded-lg border bg-muted/40 aspect-[4/3] flex items-center justify-center">
                {photoDataUrl ? (
                  <img
                    src={photoDataUrl}
                    alt="Selfie preview"
                    className="h-full w-full object-cover"
                  />
                ) : cameraError ? (
                  <div className="flex flex-col items-center gap-2 px-4 text-center text-xs text-muted-foreground">
                    <Camera className="size-6 opacity-60" />
                    <p>{t('attendance.cameraUnavailable')}</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="mr-1.5 size-3.5" />
                      {t('attendance.photoUpload')}
                    </Button>
                  </div>
                ) : (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full object-cover -scale-x-100"
                  />
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="user"
                className="hidden"
                onChange={handlePhotoChange}
              />

              <div className="flex flex-wrap gap-2">
                {photoDataUrl ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPhotoDataUrl('')}
                  >
                    <RotateCcw className="mr-1.5 size-3.5" />
                    {t('attendance.cameraRetake')}
                  </Button>
                ) : (
                  !cameraError && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={captureFromCamera}
                    >
                      <Camera className="mr-1.5 size-3.5" />
                      {t('attendance.cameraCapture')}
                    </Button>
                  )
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="mr-1.5 size-3.5" />
                  {t('attendance.photoUpload')}
                </Button>
              </div>
            </div>

            {isOutsideRadius && (
              <div className="space-y-1.5">
                <Label className="text-xs">{t('attendance.reasonLabel')} *</Label>
                <Input
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder={t('attendance.reasonPlaceholder')}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => {
                stopCamera();
                setOutOfRangeOpen(false);
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              disabled={
                submitting ||
                !photoDataUrl ||
                (isOutsideRadius && reasonInput.trim().length < 3)
              }
              onClick={() => void submitCheckAction('in')}
            >
              <LogIn className="mr-1.5 size-4" />
              {submitting ? t('common.saving') : t('attendance.clockInBtn')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
