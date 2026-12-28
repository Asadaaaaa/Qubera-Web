import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Copy, Eye, MapPin, Star, Trash2, Upload, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { EmployeeDetailDialog, getInitials } from '@/components/entity-detail-dialogs';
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
  DialogTitle,
  DialogTrigger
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
import {
  apiCreateEmployee,
  apiDeleteEmployee,
  apiFetchAttendanceOverview,
  apiUpdateEmployeeAssignments,
  type AttendanceLocationItem,
  type EmployeeItem,
  type ShiftItem,
  type TenantOverviewData
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface EmployeesViewProps {
  token: string;
  companyId: string;
  currentUserId: string;
  overview: TenantOverviewData;
  isOnline: boolean;
  onRefresh: () => Promise<void>;
}

const employeeCol = createDataTableColumnHelper<EmployeeItem>();

function sanitizePrefix(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9._-]/g, '');
}

async function resizePhotoToDataUrl(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('UNSUPPORTED_TYPE');
  }

  const bitmap = await createImageBitmap(file);
  try {
    const target = 256;
    const canvas = document.createElement('canvas');
    canvas.width = target;
    canvas.height = target;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('NO_CANVAS');

    const side = Math.min(bitmap.width, bitmap.height);
    const sx = Math.max(0, (bitmap.width - side) / 2);
    const sy = Math.max(0, (bitmap.height - side) / 2);
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, target, target);

    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    bitmap.close();
  }
}

export function EmployeesView({
  token,
  companyId,
  currentUserId,
  overview,
  isOnline,
  onRefresh
}: EmployeesViewProps) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [detailEmployee, setDetailEmployee] = useState<EmployeeItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EmployeeItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [name, setName] = useState('');
  const [usernamePrefix, setUsernamePrefix] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [roleSlug, setRoleSlug] = useState('employee');
  const [branchId, setBranchId] = useState<string>('none');
  const [locationIds, setLocationIds] = useState<string[]>([]);
  const [primaryLocationId, setPrimaryLocationId] = useState<string | null>(null);
  const [shiftId, setShiftId] = useState<string>('none');
  const [shifts, setShifts] = useState<ShiftItem[]>([]);
  const [allLocations, setAllLocations] = useState<AttendanceLocationItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void apiFetchAttendanceOverview(token, companyId)
      .then((res) => {
        setShifts(res.shifts ?? []);
        setAllLocations(res.allLocations ?? res.locations ?? []);
      })
      .catch(() => {});
  }, [token, companyId]);

  const branchLocations = useMemo(
    () => (branchId === 'none' ? [] : allLocations.filter((l) => l.branchId === branchId)),
    [allLocations, branchId]
  );
  const [createdInfo, setCreatedInfo] = useState<{
    name: string;
    username: string;
    employeeCode: string;
    photoUrl: string | null;
    temporaryPassword: string | null;
  } | null>(null);

  const companySuffix = useMemo(
    () => overview.company.slug.trim().toLowerCase().replace(/-/g, '_'),
    [overview.company.slug]
  );

  const previewUsername = usernamePrefix.trim()
    ? `${usernamePrefix.trim().replace(/^-+|-+$/g, '')}-${companySuffix}`
    : `username-${companySuffix}`;

  const employeeColumns = useMemo<Array<DataTableColumnDef<EmployeeItem>>>(
    () => [
      employeeCol.accessor('employeeCode', {
        id: 'employeeCode',
        meta: { label: t('common.code'), className: 'font-mono text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.code')} />
        ),
        cell: (info) => info.getValue()
      }),
      employeeCol.accessor((row) => `${row.name} @${row.username} ${row.email ?? ''}`, {
        id: 'employee',
        meta: { label: t('nav.employees') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('nav.employees')} />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            <Avatar className="size-8 shrink-0">
              {row.original.photoUrl && (
                <AvatarImage src={row.original.photoUrl} alt={row.original.name} />
              )}
              <AvatarFallback className="text-[11px] font-medium">
                {getInitials(row.original.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="truncate font-medium text-sm">{row.original.name}</div>
              <div className="truncate text-xs text-muted-foreground">
                @{row.original.username}
                {row.original.email ? ` · ${row.original.email}` : ''}
              </div>
            </div>
          </div>
        )
      }),
      employeeCol.accessor((row) => row.phone ?? '', {
        id: 'phone',
        meta: { label: t('common.phone'), className: 'text-xs text-muted-foreground' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.phone')} />
        ),
        cell: (info) => info.getValue() || '—'
      }),
      employeeCol.accessor((row) => row.branches.map((b) => b.branchName).join(', '), {
        id: 'branches',
        filterFn: 'multiValue',
        meta: { label: t('nav.branches'), className: 'text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('nav.branches')} />
        ),
        cell: (info) => info.getValue() || '—'
      }),
      employeeCol.accessor((row) => row.shiftName ?? '', {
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
      employeeCol.accessor((row) => row.roles.join(', '), {
        id: 'roles',
        filterFn: 'multiValue',
        meta: { label: t('common.roles') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.roles')} />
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
      employeeCol.accessor(
        (row) => (row.countsForBilling ? t('employees.seatCounted') : t('employees.seatExcluded')),
        {
          id: 'billing',
          meta: { label: t('common.billing') },
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title={t('common.billing')} />
          ),
          cell: (info) => (
            <Badge variant="outline" className="text-[11px]">
              {info.getValue()}
            </Badge>
          )
        }
      ),
      employeeCol.display({
        id: 'actions',
        enableHiding: false,
        meta: {
          label: t('employees.colActions'),
          headerClassName: 'text-right w-[72px]',
          className: 'text-right'
        },
        header: () => <span>{t('employees.colActions')}</span>,
        cell: ({ row }) => {
          const emp = row.original;
          const isSelf = emp.userId === currentUserId;
          return (
            <DataTableRowActions
              actions={[
                {
                  id: 'view',
                  label: t('employees.viewDetails'),
                  icon: <Eye className="size-3.5" />,
                  onSelect: () => setDetailEmployee(emp)
                },
                {
                  id: 'delete',
                  label: t('employees.deleteAction'),
                  icon: <Trash2 className="size-3.5" />,
                  disabled: !isOnline || isSelf,
                  title: isSelf ? t('employees.cannotDeleteSelf') : t('employees.deleteAction'),
                  destructive: true,
                  separatorBefore: true,
                  onSelect: () => setDeleteTarget(emp)
                }
              ]}
            />
          );
        }
      })
    ],
    [currentUserId, isOnline, t]
  );

  function resetForm() {
    setName('');
    setUsernamePrefix('');
    setEmail('');
    setPhone('');
    setPassword('');
    setPhotoUrl(null);
    setRoleSlug('employee');
    setBranchId('none');
    setLocationIds([]);
    setPrimaryLocationId(null);
    setShiftId('none');
    setCreatedInfo(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizePhotoToDataUrl(file);
      setPhotoUrl(dataUrl);
    } catch {
      toast.error(t('employees.photoError'));
      e.target.value = '';
    }
  }

  async function handleAddEmployee(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await apiCreateEmployee(token, companyId, {
        name: name.trim(),
        username: usernamePrefix.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        photoUrl: photoUrl ?? undefined,
        password: password || undefined,
        roleSlug,
        branchId: branchId === 'none' ? undefined : branchId,
        shiftId: shiftId === 'none' ? undefined : shiftId,
        locationIds: locationIds.length > 0 ? locationIds : undefined,
        primaryLocationId:
          primaryLocationId && locationIds.includes(primaryLocationId)
            ? primaryLocationId
            : (locationIds[0] ?? null)
      });
      setCreatedInfo({
        name: created.name,
        username: created.username,
        employeeCode: created.employeeCode,
        photoUrl: created.photoUrl,
        temporaryPassword: created.temporaryPassword
      });
      toast.success(
        t('employees.createdToast', { name: created.name, username: created.username })
      );
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('employees.createError'));
    } finally {
      setSubmitting(false);
    }
  }

  async function copyValue(value: string, messageKey: 'employees.copiedUsername' | 'employees.copiedPassword') {
    await navigator.clipboard.writeText(value);
    toast.success(t(messageKey));
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiDeleteEmployee(token, companyId, deleteTarget.id);
      toast.success(t('employees.deletedToast', { name: deleteTarget.name }));
      if (detailEmployee?.id === deleteTarget.id) setDetailEmployee(null);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('employees.deleteError'));
    } finally {
      setDeleting(false);
    }
  }

  const addEmployeeAction = (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) resetForm();
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" className="h-8 text-xs" disabled={!isOnline}>
          <UserPlus className="size-3.5 mr-1.5" />
          {t('employees.addButton')}
        </Button>
      </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader className="gap-1 pr-6 text-left">
                <DialogTitle className="text-base">
                  {createdInfo ? t('employees.createdTitle') : t('employees.addDialogTitle')}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {createdInfo
                    ? t('employees.createdDesc', { name: createdInfo.name })
                    : t('employees.addDialogDesc', { company: overview.company.name })}
                </DialogDescription>
              </DialogHeader>

              {createdInfo ? (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-2.5">
                    <Avatar className="size-9 shrink-0">
                      {createdInfo.photoUrl && (
                        <AvatarImage src={createdInfo.photoUrl} alt={createdInfo.name} />
                      )}
                      <AvatarFallback className="text-xs font-medium">
                        {getInitials(createdInfo.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{createdInfo.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {createdInfo.employeeCode}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-1">
                    <Label className="text-xs">{t('employees.createdUsername')}</Label>
                    <div className="flex items-center gap-2">
                      <Input readOnly value={createdInfo.username} className="h-8 font-mono text-xs" />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-8 shrink-0"
                        onClick={() => copyValue(createdInfo.username, 'employees.copiedUsername')}
                      >
                        <Copy className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  {createdInfo.temporaryPassword && (
                    <div className="grid gap-1">
                      <Label className="text-xs">{t('employees.createdTempPassword')}</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          readOnly
                          value={createdInfo.temporaryPassword}
                          className="h-8 font-mono text-xs"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="size-8 shrink-0"
                          onClick={() =>
                            copyValue(createdInfo.temporaryPassword!, 'employees.copiedPassword')
                          }
                        >
                          <Copy className="size-3.5" />
                        </Button>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {t('employees.createdTempNote')}
                      </p>
                    </div>
                  )}

                  <DialogFooter className="pt-1">
                    <Button type="button" size="sm" onClick={() => setOpen(false)}>
                      {t('common.done')}
                    </Button>
                  </DialogFooter>
                </div>
              ) : (
                <form onSubmit={handleAddEmployee} className="grid gap-2.5 pt-1">
                  {/* Optional Photo Upload */}
                  <div className="flex items-center gap-3">
                    <Avatar className="size-11 shrink-0 border border-border">
                      {photoUrl && <AvatarImage src={photoUrl} alt={name || 'Preview'} />}
                      <AvatarFallback className="text-xs font-medium">
                        {name.trim() ? getInitials(name) : <Users className="size-4 text-muted-foreground" />}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhotoChange}
                          className="hidden"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 gap-1.5 px-2.5 text-xs"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Upload className="size-3" />
                          <span>{t('employees.photoUpload')}</span>
                        </Button>
                        {photoUrl && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1 px-2 text-xs text-muted-foreground"
                            onClick={() => {
                              setPhotoUrl(null);
                              if (fileInputRef.current) fileInputRef.current.value = '';
                            }}
                          >
                            <Trash2 className="size-3" />
                            <span>{t('employees.photoRemove')}</span>
                          </Button>
                        )}
                      </div>
                      <p className="text-[11px] leading-tight text-muted-foreground">
                        {t('employees.photoHint')}
                      </p>
                    </div>
                  </div>

                  {/* Name */}
                  <div className="grid gap-1">
                    <Label htmlFor="emp-name" className="text-xs">
                      {t('employees.nameLabel')}
                    </Label>
                    <Input
                      id="emp-name"
                      placeholder={t('employees.namePlaceholder')}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-8 text-sm"
                      required
                    />
                  </div>

                  {/* Username + automatic company slug suffix */}
                  <div className="grid gap-1">
                    <Label htmlFor="emp-username" className="text-xs">
                      {t('employees.usernameLabel')}
                    </Label>
                    <div className="flex items-stretch rounded-md border border-input bg-transparent shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 overflow-hidden">
                      <input
                        id="emp-username"
                        type="text"
                        placeholder={t('employees.usernamePlaceholder')}
                        value={usernamePrefix}
                        onChange={(e) => setUsernamePrefix(sanitizePrefix(e.target.value))}
                        className="h-8 min-w-0 flex-1 bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground"
                        required
                      />
                      <span className="flex shrink-0 items-center border-l border-border bg-muted px-2 font-mono text-[11px] text-muted-foreground">
                        -{companySuffix}
                      </span>
                    </div>
                    <p className="text-[11px] leading-tight text-muted-foreground">
                      {t('employees.usernamePreview')}{' '}
                      <span className="font-mono text-foreground">{previewUsername}</span>
                    </p>
                  </div>

                  {/* Role & Branch */}
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="grid gap-1">
                      <Label className="text-xs">{t('common.role')}</Label>
                      <Select value={roleSlug} onValueChange={setRoleSlug}>
                        <SelectTrigger size="sm" className="w-full text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {overview.roles.map((r) => (
                            <SelectItem key={r.id} value={r.slug} className="text-xs">
                              {r.name} ({r.slug})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-1">
                      <Label className="text-xs">{t('employees.branchAssignLabel')}</Label>
                      <Select
                        value={branchId}
                        onValueChange={(val) => {
                          setBranchId(val);
                          setLocationIds([]);
                          setPrimaryLocationId(null);
                        }}
                      >
                        <SelectTrigger size="sm" className="w-full text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none" className="text-xs">
                            {t('common.none')}
                          </SelectItem>
                          {overview.branches.map((b) => (
                            <SelectItem key={b.id} value={b.id} className="text-xs">
                              {b.name} ({b.code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Optional Attendance Locations filtered by Branch */}
                  {branchId !== 'none' && (
                    <div className="grid gap-1">
                      <Label className="text-xs">{t('attendance.locationsAssignLabel')}</Label>
                      {branchLocations.length === 0 ? (
                        <p className="rounded-md border border-dashed border-border px-2.5 py-2 text-[11px] text-muted-foreground">
                          {t('attendance.locationsEmptyForBranch')}
                        </p>
                      ) : (
                        <div className="max-h-32 space-y-1 overflow-y-auto rounded-md border border-border p-1.5">
                          {branchLocations.map((loc) => {
                            const checked = locationIds.includes(loc.id);
                            const isPrimary = checked && primaryLocationId === loc.id;
                            return (
                              <div
                                key={loc.id}
                                className={`flex items-center justify-between gap-2 rounded px-2 py-1 text-xs ${
                                  checked ? 'bg-muted/50' : ''
                                }`}
                              >
                                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => {
                                      setLocationIds((prev) => {
                                        const exists = prev.includes(loc.id);
                                        const next = exists
                                          ? prev.filter((id) => id !== loc.id)
                                          : [...prev, loc.id];
                                        if (exists && primaryLocationId === loc.id) {
                                          setPrimaryLocationId(next[0] ?? null);
                                        } else if (!exists && !primaryLocationId) {
                                          setPrimaryLocationId(loc.id);
                                        }
                                        return next;
                                      });
                                    }}
                                    className="size-3.5 accent-foreground"
                                  />
                                  <MapPin className="size-3 shrink-0 text-muted-foreground" />
                                  <span className="truncate font-medium">{loc.name}</span>
                                </label>
                                {checked && (
                                  <Button
                                    type="button"
                                    variant={isPrimary ? 'default' : 'outline'}
                                    size="sm"
                                    className="h-5 gap-1 px-1.5 text-[10px] shrink-0"
                                    onClick={() => setPrimaryLocationId(loc.id)}
                                  >
                                    <Star
                                      className={`size-2.5 ${isPrimary ? 'fill-current' : ''}`}
                                    />
                                    {isPrimary
                                      ? t('attendance.primaryBadge')
                                      : t('attendance.setPrimary')}
                                  </Button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Optional Shift */}
                  {shifts.length > 0 && (
                    <div className="grid gap-1">
                      <Label className="text-xs">{t('attendance.assignedShift')}</Label>
                      <Select value={shiftId} onValueChange={setShiftId}>
                        <SelectTrigger size="sm" className="w-full text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none" className="text-xs">
                            {t('attendance.noShift')}
                          </SelectItem>
                          {shifts.map((s) => (
                            <SelectItem key={s.id} value={s.id} className="text-xs">
                              {s.name} ({s.code})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Optional Email & Phone */}
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="grid gap-1">
                      <Label htmlFor="emp-email" className="text-xs">
                        {t('employees.emailOptionalLabel')}
                      </Label>
                      <Input
                        id="emp-email"
                        type="email"
                        placeholder={t('employees.emailPlaceholder')}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div className="grid gap-1">
                      <Label htmlFor="emp-phone" className="text-xs">
                        {t('employees.phoneOptionalLabel')}
                      </Label>
                      <Input
                        id="emp-phone"
                        type="tel"
                        placeholder={t('employees.phonePlaceholder')}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  {/* Optional Initial Password */}
                  <div className="grid gap-1">
                    <Label htmlFor="emp-password" className="text-xs">
                      {t('employees.passwordOptionalLabel')}
                    </Label>
                    <Input
                      id="emp-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder={t('employees.passwordOptionalPlaceholder')}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      minLength={8}
                      className="h-8 text-xs"
                    />
                    <p className="text-[11px] leading-tight text-muted-foreground">
                      {t('employees.passwordOptionalHint')}
                    </p>
                  </div>

                  <DialogFooter className="pt-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setOpen(false)}
                    >
                      {t('common.cancel')}
                    </Button>
                    <Button type="submit" size="sm" disabled={submitting}>
                      {submitting ? t('employees.adding') : t('employees.submitAdd')}
                    </Button>
                  </DialogFooter>
                </form>
              )}
            </DialogContent>
    </Dialog>
  );

  const employeeFilters = useMemo(
    () => [
      {
        id: 'roles',
        label: t('common.roles'),
        options: overview.roles.map((r) => ({ value: r.slug, label: r.name }))
      },
      {
        id: 'branches',
        label: t('nav.branches'),
        options: overview.branches.map((b) => ({ value: b.name, label: b.name }))
      }
    ],
    [overview.branches, overview.roles, t]
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 p-4 lg:p-6">
      <Card>
        <CardHeader className="space-y-1">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="size-4" />
            {t('employees.cardTitle')}
          </CardTitle>
          <CardDescription>{t('employees.cardDesc')}</CardDescription>
        </CardHeader>

        <CardContent>
          <DataTable
            columns={employeeColumns}
            data={overview.employees}
            getRowId={(row) => row.id}
            onRowClick={(emp) => setDetailEmployee(emp)}
            filters={employeeFilters}
            actionBar={addEmployeeAction}
            initialColumnVisibility={{ billing: false }}
            searchPlaceholder={t('common.searchEmployeesPlaceholder')}
            emptyMessage={t('overview.emptyEmployees')}
          />
        </CardContent>
      </Card>

      <EmployeeDetailDialog
        employee={detailEmployee}
        onClose={() => setDetailEmployee(null)}
        branches={overview.branches}
        allLocations={allLocations}
        shifts={shifts}
        canEditAssignments={isOnline}
        onUpdateAssignments={async (empId, payload) => {
          try {
            await apiUpdateEmployeeAssignments(token, companyId, empId, payload);
            toast.success(t('attendance.assignmentsSavedToast'));
            await onRefresh();
            const nextBranches = overview.branches
              .filter((b) => payload.branchIds.includes(b.id))
              .map((b) => ({
                branchId: b.id,
                branchName: b.name,
                branchCode: b.code,
                isPrimary: b.id === payload.primaryBranchId
              }));
            const nextLocations = allLocations
              .filter((l) => payload.locationIds.includes(l.id))
              .map((l) => ({
                locationId: l.id,
                locationName: l.name,
                branchId: l.branchId,
                branchName: l.branchName,
                radiusMeters: l.radiusMeters,
                isPrimary: l.id === payload.primaryLocationId
              }))
              .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
            const matchedShift = payload.shiftId
              ? shifts.find((s) => s.id === payload.shiftId)
              : null;
            setDetailEmployee((prev) =>
              prev && prev.id === empId
                ? {
                    ...prev,
                    branches: nextBranches,
                    locations: nextLocations,
                    shiftId: payload.shiftId,
                    shiftName: matchedShift?.name ?? null,
                    shiftCode: matchedShift?.code ?? null
                  }
                : prev
            );
          } catch (err) {
            toast.error(err instanceof Error ? err.message : t('attendance.assignmentsSaveError'));
          }
        }}
        canDelete
        deleteDisabled={!isOnline || detailEmployee?.userId === currentUserId}
        onRequestDelete={(emp) => setDeleteTarget(emp)}
      />

      {/* Delete Confirmation Modal */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(v) => {
          if (!v && !deleting) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader className="gap-1.5 pr-6 text-left">
            <DialogTitle className="text-base">{t('employees.deleteTitle')}</DialogTitle>
            <DialogDescription className="text-xs leading-relaxed">
              {deleteTarget
                ? t('employees.deleteDesc', {
                    name: deleteTarget.name,
                    username: deleteTarget.username,
                    company: overview.company.name
                  })
                : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
            >
              {deleting ? t('employees.deleting') : t('employees.deleteConfirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
