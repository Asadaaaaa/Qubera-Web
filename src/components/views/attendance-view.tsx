import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Camera,
  Check,
  Clock,
  Eye,
  LocateFixed,
  MapPin,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2,
  Upload,
  Wifi,
  X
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
import { LocationMap } from '@/components/ui/location-map';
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
  apiAddLocationIp,
  apiClockAction,
  apiCreateAttendanceLocation,
  apiCreateShift,
  apiDecideApproval,
  apiDeleteAttendanceLocation,
  apiDeleteLocationIp,
  apiDeleteShift,
  apiFetchAttendanceOverview,
  apiFetchLocationQr,
  type AttendanceApprovalItem,
  type AttendanceLocationItem,
  type AttendanceOverviewData,
  type AttendanceRecordItem,
  type LocationQrData,
  type ShiftItem,
  type TenantOverviewData
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface AttendanceViewProps {
  token: string;
  companyId: string;
  overview: TenantOverviewData;
  isOnline: boolean;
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

const recordCol = createDataTableColumnHelper<AttendanceRecordItem>();
const approvalCol = createDataTableColumnHelper<AttendanceApprovalItem>();
const locationCol = createDataTableColumnHelper<AttendanceLocationItem>();
const shiftCol = createDataTableColumnHelper<ShiftItem>();

export function AttendanceView({ token, companyId, overview, isOnline }: AttendanceViewProps) {
  const { t } = useI18n();
  const [data, setData] = useState<AttendanceOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('clock');

  // Clock-in/out state
  const [selectedLocationId, setSelectedLocationId] = useState<string>('');
  const [selectedShiftId, setSelectedShiftId] = useState<string>('none');
  const [latInput, setLatInput] = useState('-6.200000');
  const [lngInput, setLngInput] = useState('106.800000');
  const [qrInput, setQrInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [clockSubmitting, setClockSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modals
  const [addLocationOpen, setAddLocationOpen] = useState(false);
  const [addShiftOpen, setAddShiftOpen] = useState(false);
  const [qrDialog, setQrDialog] = useState<LocationQrData | null>(null);
  const [qrCountdown, setQrCountdown] = useState(0);
  const [ipDialogLocation, setIpDialogLocation] = useState<AttendanceLocationItem | null>(null);
  const [detailRecord, setDetailRecord] = useState<AttendanceRecordItem | null>(null);
  const [detailApproval, setDetailApproval] = useState<AttendanceApprovalItem | null>(null);
  const [detailLocation, setDetailLocation] = useState<AttendanceLocationItem | null>(null);
  const [detailShift, setDetailShift] = useState<ShiftItem | null>(null);

  // Add Location form
  const [locBranchId, setLocBranchId] = useState(overview.branches[0]?.id ?? '');
  const [locName, setLocName] = useState('');
  const [locLat, setLocLat] = useState('-6.200000');
  const [locLng, setLocLng] = useState('106.800000');
  const [locRadius, setLocRadius] = useState('100');
  const [locRequirePhoto, setLocRequirePhoto] = useState(false);
  const [locRequireQr, setLocRequireQr] = useState(false);
  const [locRequireWifi, setLocRequireWifi] = useState(false);
  const [locSubmitting, setLocSubmitting] = useState(false);

  // Add IP form
  const [newIpAddress, setNewIpAddress] = useState('');
  const [newIpLabel, setNewIpLabel] = useState('');
  const [ipSubmitting, setIpSubmitting] = useState(false);

  // Add Shift form
  const [shiftName, setShiftName] = useState('');
  const [shiftCode, setShiftCode] = useState('');
  const [shiftStart, setShiftStart] = useState('08:00');
  const [shiftEnd, setShiftEnd] = useState('17:00');
  const [shiftGrace, setShiftGrace] = useState('15');
  const [shiftOvernight, setShiftOvernight] = useState(false);
  const [shiftSubmitting, setShiftSubmitting] = useState(false);

  const [decidingId, setDecidingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const next = await apiFetchAttendanceOverview(token, companyId);
      setData(next);
      setSelectedLocationId((prev) =>
        prev && next.locations.some((l) => l.id === prev)
          ? prev
          : (next.locations[0]?.id ?? '')
      );
      setIpDialogLocation((prev) =>
        prev ? (next.locations.find((l) => l.id === prev.id) ?? null) : null
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.loadWorkspaceError'));
    } finally {
      setLoading(false);
    }
  }, [token, companyId, t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Countdown + auto-refresh for dynamic QR modal
  useEffect(() => {
    if (!qrDialog) return;
    const tick = () => {
      const secs = Math.max(0, Math.ceil((new Date(qrDialog.expiresAt).getTime() - Date.now()) / 1000));
      setQrCountdown(secs);
      if (secs === 0) {
        void apiFetchLocationQr(token, companyId, qrDialog.locationId)
          .then((next) => setQrDialog(next))
          .catch(() => {});
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [qrDialog, token, companyId]);

  const selectedLocation = useMemo(
    () => data?.locations.find((l) => l.id === selectedLocationId) ?? null,
    [data, selectedLocationId]
  );

  const distancePreview = useMemo(() => {
    if (!selectedLocation) return null;
    const lat = Number(latInput);
    const lng = Number(lngInput);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const meters = haversineMeters(lat, lng, selectedLocation.latitude, selectedLocation.longitude);
    return {
      meters,
      withinRadius: meters <= selectedLocation.radiusMeters
    };
  }, [selectedLocation, latInput, lngInput]);

  const isOutsideRadius = distancePreview ? !distancePreview.withinRadius : false;
  const requiresPhotoNow = Boolean(isOutsideRadius || selectedLocation?.requirePhoto);

  const statusLabel = (status: string) => {
    switch (status) {
      case 'present':
        return t('attendance.status_present');
      case 'late':
        return t('attendance.status_late');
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

  function captureGps(target: 'clock' | 'location') {
    if (!navigator.geolocation) {
      toast.error(t('attendance.gpsError'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        if (target === 'clock') {
          setLatInput(lat);
          setLngInput(lng);
        } else {
          setLocLat(lat);
          setLocLng(lng);
        }
        toast.success(t('attendance.gpsSuccess'));
      },
      () => toast.error(t('attendance.gpsError')),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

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

  async function handleClock(action: 'in' | 'out') {
    if (!selectedLocation) return;
    setClockSubmitting(true);
    try {
      const res = await apiClockAction(token, companyId, action, {
        branchLocationId: selectedLocation.id,
        latitude: Number(latInput),
        longitude: Number(lngInput),
        shiftId: action === 'in' && selectedShiftId !== 'none' ? selectedShiftId : undefined,
        qrToken: qrInput.trim() || undefined,
        reason: reasonInput.trim() || undefined,
        photoUrl: photoDataUrl || undefined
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
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Clock action failed');
    } finally {
      setClockSubmitting(false);
    }
  }

  async function handleCreateLocation(e: FormEvent) {
    e.preventDefault();
    setLocSubmitting(true);
    try {
      await apiCreateAttendanceLocation(token, companyId, {
        branchId: locBranchId || overview.branches[0]?.id || '',
        name: locName.trim(),
        latitude: Number(locLat),
        longitude: Number(locLng),
        radiusMeters: Number(locRadius) || 100,
        requirePhoto: locRequirePhoto,
        requireQr: locRequireQr,
        requireWifi: locRequireWifi
      });
      toast.success(t('attendance.locationCreated', { name: locName.trim() }));
      setAddLocationOpen(false);
      setLocName('');
      setLocRequirePhoto(false);
      setLocRequireQr(false);
      setLocRequireWifi(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create location');
    } finally {
      setLocSubmitting(false);
    }
  }

  async function handleDeleteLocation(loc: AttendanceLocationItem) {
    try {
      await apiDeleteAttendanceLocation(token, companyId, loc.id);
      toast.success(t('attendance.locationDeleted'));
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete location');
    }
  }

  async function handleOpenQr(loc: AttendanceLocationItem) {
    try {
      const qr = await apiFetchLocationQr(token, companyId, loc.id);
      setQrDialog(qr);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to generate QR');
    }
  }

  async function handleAddIp(e: FormEvent) {
    e.preventDefault();
    if (!ipDialogLocation) return;
    setIpSubmitting(true);
    try {
      await apiAddLocationIp(token, companyId, ipDialogLocation.id, {
        ipAddress: newIpAddress.trim(),
        label: newIpLabel.trim() || undefined
      });
      toast.success(t('attendance.ipAdded'));
      setNewIpAddress('');
      setNewIpLabel('');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add IP');
    } finally {
      setIpSubmitting(false);
    }
  }

  async function handleDeleteIp(ipId: string) {
    try {
      await apiDeleteLocationIp(token, companyId, ipId);
      toast.success(t('attendance.ipRemoved'));
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove IP');
    }
  }

  async function handleCreateShift(e: FormEvent) {
    e.preventDefault();
    setShiftSubmitting(true);
    try {
      await apiCreateShift(token, companyId, {
        name: shiftName.trim(),
        code: shiftCode.trim().toUpperCase(),
        startTime: shiftStart,
        endTime: shiftEnd,
        graceMinutes: Number(shiftGrace) || 0,
        isOvernight: shiftOvernight
      });
      toast.success(t('attendance.shiftCreated', { name: shiftName.trim() }));
      setAddShiftOpen(false);
      setShiftName('');
      setShiftCode('');
      setShiftOvernight(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create shift');
    } finally {
      setShiftSubmitting(false);
    }
  }

  async function handleDeleteShift(shift: ShiftItem) {
    try {
      await apiDeleteShift(token, companyId, shift.id);
      toast.success(t('attendance.shiftDeleted'));
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete shift');
    }
  }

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
        meta: { label: t('common.actions'), headerClassName: 'text-right w-[72px]', className: 'text-right' },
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
        meta: { label: t('common.actions'), headerClassName: 'text-right w-[72px]', className: 'text-right' },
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
          if (item.status === 'pending') {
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
    [t]
  );

  const locationColumns = useMemo<Array<DataTableColumnDef<AttendanceLocationItem>>>(
    () => [
      locationCol.accessor('name', {
        id: 'name',
        meta: { label: t('common.name'), className: 'font-medium' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('common.name')} />,
        cell: ({ row }) => (
          <div>
            <div>{row.original.name}</div>
            <div className="text-xs text-muted-foreground">{row.original.branchName}</div>
          </div>
        )
      }),
      locationCol.accessor('radiusMeters', {
        id: 'radiusMeters',
        meta: { label: t('attendance.radiusMeters'), className: 'font-mono text-xs' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.radiusMeters')} />,
        cell: (info) => `${info.getValue()}m`
      }),
      locationCol.accessor((row) => [row.requireQr ? 'QR' : '', row.requireWifi ? 'WiFi' : '', row.requirePhoto ? 'Photo' : ''].filter(Boolean).join(', ') || 'GPS', {
        id: 'rules',
        meta: { label: t('attendance.verificationRules') },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.verificationRules')} />,
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            <Badge variant="outline" className="text-[10px]">GPS</Badge>
            {row.original.requireQr && <Badge variant="outline" className="text-[10px]">QR</Badge>}
            {row.original.requireWifi && <Badge variant="outline" className="text-[10px]">WiFi</Badge>}
            {row.original.requirePhoto && <Badge variant="outline" className="text-[10px]">Photo</Badge>}
          </div>
        )
      }),
      locationCol.accessor((row) => row.ips.length, {
        id: 'ips',
        meta: { label: t('attendance.colIps'), className: 'font-mono text-xs' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.colIps')} />,
        cell: (info) => info.getValue()
      }),
      locationCol.display({
        id: 'actions',
        enableHiding: false,
        meta: { label: t('common.actions'), headerClassName: 'text-right w-[72px]', className: 'text-right' },
        header: () => <span>{t('common.actions')}</span>,
        cell: ({ row }) => {
          const loc = row.original;
          return (
            <DataTableRowActions
              actions={[
                { id: 'qr', label: t('attendance.showQr'), icon: <QrCode className="size-3.5" />, onSelect: () => void handleOpenQr(loc) },
                { id: 'ips', label: t('attendance.manageIps'), icon: <Wifi className="size-3.5" />, onSelect: () => setIpDialogLocation(loc) },
                { id: 'delete', label: t('attendance.deleteAction'), icon: <Trash2 className="size-3.5" />, onSelect: () => void handleDeleteLocation(loc), destructive: true }
              ]}
            />
          );
        }
      })
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t]
  );

  const shiftColumns = useMemo<Array<DataTableColumnDef<ShiftItem>>>(
    () => [
      shiftCol.accessor('code', {
        id: 'code',
        meta: { label: t('common.code'), className: 'font-mono text-xs font-medium' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('common.code')} />,
        cell: (info) => info.getValue()
      }),
      shiftCol.accessor('name', {
        id: 'name',
        meta: { label: t('common.name'), className: 'font-medium' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('common.name')} />,
        cell: (info) => info.getValue()
      }),
      shiftCol.accessor((row) => `${row.startTime} - ${row.endTime}`, {
        id: 'hours',
        meta: { label: t('attendance.colHours'), className: 'font-mono text-xs' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.colHours')} />,
        cell: (info) => info.getValue()
      }),
      shiftCol.accessor('graceMinutes', {
        id: 'graceMinutes',
        meta: { label: t('attendance.graceMinutes'), className: 'font-mono text-xs' },
        header: ({ column }) => <DataTableColumnHeader column={column} title={t('attendance.graceMinutes')} />,
        cell: (info) => `${info.getValue()}m`
      }),
      shiftCol.display({
        id: 'actions',
        enableHiding: false,
        meta: { label: t('common.actions'), headerClassName: 'text-right w-[72px]', className: 'text-right' },
        header: () => <span>{t('common.actions')}</span>,
        cell: ({ row }) => (
          <DataTableRowActions
            actions={[
              {
                id: 'delete',
                label: t('attendance.deleteAction'),
                icon: <Trash2 className="size-3.5" />,
                onSelect: () => void handleDeleteShift(row.original),
                destructive: true
              }
            ]}
          />
        )
      })
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t]
  );

  if (loading && !data) {
    return (
      <div className="w-full min-w-0 p-4 lg:p-6 space-y-4">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  const locations = data?.locations ?? [];
  const shifts = data?.shifts ?? [];
  const records = data?.records ?? [];
  const approvals = data?.approvals ?? [];
  const todayAtt = data?.todayAttendance ?? null;
  const presentToday = records.filter(
    (r) => r.workDate === data?.today && (r.status === 'present' || r.status === 'late')
  ).length;
  const pendingCount = approvals.filter((a) => a.status === 'pending').length;

  return (
    <div className="w-full min-w-0 p-4 lg:p-6 space-y-6">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Card className="py-3.5">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">{t('attendance.kpiLocations')}</CardDescription>
            <CardTitle className="text-xl font-semibold tabular-nums">{locations.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-3.5">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">{t('attendance.kpiPresent')}</CardDescription>
            <CardTitle className="text-xl font-semibold tabular-nums">{presentToday}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-3.5">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">{t('attendance.kpiPending')}</CardDescription>
            <CardTitle className="text-xl font-semibold tabular-nums">{pendingCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="py-3.5">
          <CardHeader className="px-4 pb-0">
            <CardDescription className="text-xs">{t('attendance.kpiShifts')}</CardDescription>
            <CardTitle className="text-xl font-semibold tabular-nums">{shifts.length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-fit">
          <TabsTrigger value="clock">{t('attendance.tabClock')}</TabsTrigger>
          <TabsTrigger value="records">{t('attendance.tabRecords')}</TabsTrigger>
          <TabsTrigger value="approvals">
            {t('attendance.tabApprovals')}
            {pendingCount > 0 ? ` (${pendingCount})` : ''}
          </TabsTrigger>
          <TabsTrigger value="locations">{t('attendance.tabLocations')}</TabsTrigger>
          <TabsTrigger value="shifts">{t('attendance.tabShifts')}</TabsTrigger>
        </TabsList>

        {/* CLOCK IN / OUT */}
        <TabsContent value="clock" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock className="size-4" />
                  {t('attendance.tabClock')}
                </CardTitle>
                <CardDescription>{t('attendance.desc')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {locations.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground space-y-3">
                    <p>{t('attendance.noLocationWarning')}</p>
                    <Button size="sm" onClick={() => setActiveTab('locations')}>
                      <MapPin className="mr-1.5 size-4" />
                      {t('attendance.addLocation')}
                    </Button>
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

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="space-y-1.5">
                        <Label>{t('attendance.latitude')}</Label>
                        <Input value={latInput} onChange={(e) => setLatInput(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t('attendance.longitude')}</Label>
                        <Input value={lngInput} onChange={(e) => setLngInput(e.target.value)} />
                      </div>
                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full"
                          onClick={() => captureGps('clock')}
                        >
                          <LocateFixed className="mr-1.5 size-4" />
                          {t('attendance.useMyGps')}
                        </Button>
                      </div>
                    </div>

                    {selectedLocation && (
                      <div className="space-y-1.5">
                        <LocationMap
                          latitude={selectedLocation.latitude}
                          longitude={selectedLocation.longitude}
                          radiusMeters={selectedLocation.radiusMeters}
                          userLocation={{
                            lat: Number.isFinite(Number(latInput)) ? Number(latInput) : selectedLocation.latitude,
                            lng: Number.isFinite(Number(lngInput)) ? Number(lngInput) : selectedLocation.longitude
                          }}
                          withinRadius={distancePreview?.withinRadius ?? true}
                          interactive
                          onUserLocationChange={(lat, lng) => {
                            setLatInput(lat.toFixed(6));
                            setLngInput(lng.toFixed(6));
                          }}
                          className="h-52 sm:h-60"
                        />
                        <p className="text-[11px] text-muted-foreground">
                          {t('attendance.mapCheckInHint')}
                        </p>
                      </div>
                    )}

                    {distancePreview && (
                      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs">
                        <span className="text-muted-foreground">{t('attendance.distanceLabel')}:</span>
                        <span className="font-mono font-medium">{distancePreview.meters}m</span>
                        <Badge variant={distancePreview.withinRadius ? 'default' : 'outline'}>
                          {distancePreview.withinRadius
                            ? t('attendance.withinRadius')
                            : t('attendance.outsideRadius')}
                        </Badge>
                      </div>
                    )}

                    {selectedLocation?.requireQr && selectedLocation?.requireWifi && (
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <ShieldCheck className="size-3.5" />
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
                        <Wifi className="size-3.5" />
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

                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        disabled={!isOnline || clockSubmitting || Boolean(todayAtt?.clockInAt)}
                        onClick={() => void handleClock('in')}
                      >
                        <Camera className="mr-1.5 size-4" />
                        {t('attendance.clockInBtn')}
                      </Button>
                      <Button
                        variant="outline"
                        disabled={!isOnline || clockSubmitting || !todayAtt?.clockInAt || Boolean(todayAtt?.clockOutAt)}
                        onClick={() => void handleClock('out')}
                      >
                        <Clock className="mr-1.5 size-4" />
                        {t('attendance.clockOutBtn')}
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t('attendance.todayStatus')}</CardTitle>
                <CardDescription className="font-mono text-xs">{data?.today ?? '—'}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t('common.status')}</span>
                  <Badge variant={todayAtt ? 'default' : 'outline'}>
                    {!todayAtt
                      ? t('attendance.notClockedIn')
                      : todayAtt.clockOutAt
                        ? t('attendance.completed')
                        : todayAtt.status === 'pending_approval'
                          ? t('attendance.pendingApproval')
                          : t('attendance.clockedIn')}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t('attendance.colClockIn')}</span>
                  <span className="font-mono">{formatTimeShort(todayAtt?.clockInAt ?? null)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t('attendance.colClockOut')}</span>
                  <span className="font-mono">{formatTimeShort(todayAtt?.clockOutAt ?? null)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t('attendance.colDistance')}</span>
                  <span className="font-mono">
                    {todayAtt?.clockInDistanceMeters !== null && todayAtt?.clockInDistanceMeters !== undefined
                      ? `${todayAtt.clockInDistanceMeters}m`
                      : '—'}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* RECORDS */}
        <TabsContent value="records">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('attendance.tabRecords')}</CardTitle>
              <CardDescription>{t('attendance.desc')}</CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={recordColumns}
                data={records}
                onRowClick={(row) => setDetailRecord(row)}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* APPROVALS */}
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

        {/* LOCATIONS */}
        <TabsContent value="locations">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('attendance.tabLocations')}</CardTitle>
              <CardDescription>{t('attendance.addLocationDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={locationColumns}
                data={locations}
                onRowClick={(row) => setDetailLocation(row)}
                actionBar={
                  <Button
                    size="sm"
                    disabled={!isOnline || overview.branches.length === 0}
                    onClick={() => {
                      setLocBranchId(overview.branches[0]?.id ?? '');
                      setAddLocationOpen(true);
                    }}
                  >
                    <Plus className="mr-1.5 size-4" />
                    {t('attendance.addLocation')}
                  </Button>
                }
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* SHIFTS */}
        <TabsContent value="shifts">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('attendance.tabShifts')}</CardTitle>
              <CardDescription>{t('attendance.addShiftDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={shiftColumns}
                data={shifts}
                onRowClick={(row) => setDetailShift(row)}
                actionBar={
                  <Button size="sm" disabled={!isOnline} onClick={() => setAddShiftOpen(true)}>
                    <Plus className="mr-1.5 size-4" />
                    {t('attendance.addShift')}
                  </Button>
                }
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Location Dialog */}
      <Dialog open={addLocationOpen} onOpenChange={setAddLocationOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('attendance.addLocation')}</DialogTitle>
            <DialogDescription>{t('attendance.addLocationDesc')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateLocation} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t('attendance.branchLabel')}</Label>
                <Select value={locBranchId} onValueChange={setLocBranchId}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {overview.branches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name} ({b.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t('attendance.locationName')}</Label>
                <Input
                  required
                  value={locName}
                  onChange={(e) => setLocName(e.target.value)}
                  placeholder={t('attendance.locationNamePlaceholder')}
                />
              </div>
            </div>

            {addLocationOpen && (
              <div className="space-y-1.5">
                <LocationMap
                  latitude={Number(locLat)}
                  longitude={Number(locLng)}
                  radiusMeters={Number(locRadius) || 100}
                  interactive
                  showSearch
                  searchPlaceholder={t('attendance.mapSearchPlaceholder')}
                  searchEmptyLabel={t('attendance.mapSearchEmpty')}
                  searchErrorLabel={t('attendance.mapSearchError')}
                  onChange={(lat, lng) => {
                    setLocLat(lat.toFixed(6));
                    setLocLng(lng.toFixed(6));
                  }}
                  className="h-52 sm:h-56"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-muted-foreground">{t('attendance.mapHint')}</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2.5 text-xs"
                    onClick={() => captureGps('location')}
                  >
                    <LocateFixed className="mr-1.5 size-3" />
                    {t('attendance.useMyGps')}
                  </Button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label className="text-xs">{t('attendance.latitude')}</Label>
                <Input
                  required
                  value={locLat}
                  onChange={(e) => setLocLat(e.target.value)}
                  className="h-8 font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{t('attendance.longitude')}</Label>
                <Input
                  required
                  value={locLng}
                  onChange={(e) => setLocLng(e.target.value)}
                  className="h-8 font-mono text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs">{t('attendance.radiusMeters')}</Label>
                <span className="font-mono text-xs text-muted-foreground">
                  {Number(locRadius) || 100}m
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={10}
                  max={1000}
                  step={10}
                  value={Math.min(1000, Math.max(10, Number(locRadius) || 100))}
                  onChange={(e) => setLocRadius(e.target.value)}
                  className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-border accent-primary"
                  aria-label={t('attendance.radiusMeters')}
                />
                <Input
                  type="number"
                  min={10}
                  max={5000}
                  required
                  value={locRadius}
                  onChange={(e) => setLocRadius(e.target.value)}
                  className="h-8 w-20 font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={locRequirePhoto}
                  onChange={(e) => setLocRequirePhoto(e.target.checked)}
                />
                {t('attendance.requirePhoto')}
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={locRequireQr}
                  onChange={(e) => setLocRequireQr(e.target.checked)}
                />
                {t('attendance.requireQr')}
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={locRequireWifi}
                  onChange={(e) => setLocRequireWifi(e.target.checked)}
                />
                {t('attendance.requireWifi')}
              </label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddLocationOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={locSubmitting}>
                {locSubmitting ? t('common.saving') : t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Shift Dialog */}
      <Dialog open={addShiftOpen} onOpenChange={setAddShiftOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('attendance.addShift')}</DialogTitle>
            <DialogDescription>{t('attendance.addShiftDesc')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateShift} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label>{t('attendance.shiftName')}</Label>
                <Input
                  required
                  value={shiftName}
                  onChange={(e) => setShiftName(e.target.value)}
                  placeholder={t('attendance.shiftNamePlaceholder')}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t('attendance.shiftCode')}</Label>
                <Input
                  required
                  value={shiftCode}
                  onChange={(e) => setShiftCode(e.target.value.toUpperCase())}
                  placeholder={t('attendance.shiftCodePlaceholder')}
                  className="font-mono uppercase"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label>{t('attendance.startTime')}</Label>
                <Input type="time" required value={shiftStart} onChange={(e) => setShiftStart(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('attendance.endTime')}</Label>
                <Input type="time" required value={shiftEnd} onChange={(e) => setShiftEnd(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t('attendance.graceMinutes')}</Label>
              <Input
                type="number"
                min={0}
                max={120}
                value={shiftGrace}
                onChange={(e) => setShiftGrace(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={shiftOvernight}
                onChange={(e) => setShiftOvernight(e.target.checked)}
              />
              {t('attendance.overnight')}
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddShiftOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={shiftSubmitting}>
                {shiftSubmitting ? t('common.saving') : t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dynamic QR Dialog */}
      <Dialog open={Boolean(qrDialog)} onOpenChange={(o) => !o && setQrDialog(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t('attendance.qrTitle')}</DialogTitle>
            <DialogDescription>
              {t('attendance.qrDesc', { name: qrDialog?.locationName ?? '' })}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="rounded-xl border bg-muted/40 px-6 py-5 font-mono text-2xl font-bold tracking-[0.2em]">
              {qrDialog?.token}
            </div>
            <Badge variant="outline">
              {t('attendance.qrExpiresIn', { seconds: qrCountdown })}
            </Badge>
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => setQrDialog(null)}>{t('common.done')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* WiFi IP Whitelist Dialog */}
      <Dialog open={Boolean(ipDialogLocation)} onOpenChange={(o) => !o && setIpDialogLocation(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('attendance.wifiIpsTitle')}</DialogTitle>
            <DialogDescription>
              {t('attendance.wifiIpsDesc', { name: ipDialogLocation?.name ?? '' })}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddIp} className="grid gap-2 sm:grid-cols-3">
            <Input
              required
              value={newIpAddress}
              onChange={(e) => setNewIpAddress(e.target.value)}
              placeholder={t('attendance.ipAddressPlaceholder')}
              className="font-mono text-xs sm:col-span-1"
            />
            <Input
              value={newIpLabel}
              onChange={(e) => setNewIpLabel(e.target.value)}
              placeholder={t('attendance.ipLabelPlaceholder')}
              className="text-xs sm:col-span-1"
            />
            <Button type="submit" size="sm" disabled={ipSubmitting}>
              {t('attendance.addIpBtn')}
            </Button>
          </form>
          <div className="space-y-2 pt-2">
            {(ipDialogLocation?.ips ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">{t('attendance.noIps')}</p>
            ) : (
              ipDialogLocation?.ips.map((ip) => (
                <div
                  key={ip.id}
                  className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-mono font-medium">{ip.ipAddress}</div>
                    {ip.label && <div className="text-muted-foreground">{ip.label}</div>}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    onClick={() => void handleDeleteIp(ip.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))
            )}
          </div>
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
              {detailApproval.status === 'pending' && (
                <DialogFooter>
                  <Button
                    variant="outline"
                    disabled={decidingId === detailApproval.id}
                    onClick={() => void handleDecideApproval(detailApproval.id, 'rejected')}
                  >
                    {t('attendance.reject')}
                  </Button>
                  <Button
                    disabled={decidingId === detailApproval.id}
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

      {/* Location Detail Dialog */}
      <Dialog open={Boolean(detailLocation)} onOpenChange={(o) => !o && setDetailLocation(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('attendance.detailLocationTitle')}</DialogTitle>
            <DialogDescription>{detailLocation?.name}</DialogDescription>
          </DialogHeader>
          {detailLocation && (
            <div className="space-y-3 text-xs">
              <LocationMap
                latitude={detailLocation.latitude}
                longitude={detailLocation.longitude}
                radiusMeters={detailLocation.radiusMeters}
                interactive={false}
                className="h-48"
              />
              <div className="space-y-2">
                <div className="flex justify-between"><span className="text-muted-foreground">{t('attendance.branchLabel')}</span><span>{detailLocation.branchName}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">{t('attendance.latitude')}</span><span className="font-mono">{detailLocation.latitude}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">{t('attendance.longitude')}</span><span className="font-mono">{detailLocation.longitude}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">{t('attendance.radiusMeters')}</span><span className="font-mono">{detailLocation.radiusMeters}m</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">{t('attendance.colIps')}</span><span className="font-mono">{detailLocation.ips.length}</span></div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Shift Detail Dialog */}
      <Dialog open={Boolean(detailShift)} onOpenChange={(o) => !o && setDetailShift(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t('attendance.detailShiftTitle')}</DialogTitle>
            <DialogDescription>{detailShift?.name}</DialogDescription>
          </DialogHeader>
          {detailShift && (
            <div className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">{t('common.code')}</span><span className="font-mono">{detailShift.code}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">{t('attendance.colHours')}</span><span className="font-mono">{detailShift.startTime} - {detailShift.endTime}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">{t('attendance.graceMinutes')}</span><span className="font-mono">{detailShift.graceMinutes}m</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">{t('attendance.overnight')}</span><span>{detailShift.isOvernight ? 'Yes' : 'No'}</span></div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
