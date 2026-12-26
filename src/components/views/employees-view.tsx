import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Copy, Eye, Trash2, Upload, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  createDataTableColumnHelper,
  DataTable,
  DataTableColumnHeader,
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
  type EmployeeItem,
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

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'U';
}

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
  const { locale, t } = useI18n();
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
  const [submitting, setSubmitting] = useState(false);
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
        meta: { label: t('nav.branches'), className: 'text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('nav.branches')} />
        ),
        cell: (info) => info.getValue() || '—'
      }),
      employeeCol.accessor((row) => row.roles.join(', '), {
        id: 'roles',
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
          headerClassName: 'text-right w-[92px]',
          className: 'text-right'
        },
        header: () => <span>{t('employees.colActions')}</span>,
        cell: ({ row }) => {
          const emp = row.original;
          const isSelf = emp.userId === currentUserId;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => setDetailEmployee(emp)}
                aria-label={t('employees.viewDetails')}
                title={t('employees.viewDetails')}
              >
                <Eye className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                disabled={!isOnline || isSelf}
                onClick={() => setDeleteTarget(emp)}
                aria-label={
                  isSelf ? t('employees.cannotDeleteSelf') : t('employees.deleteAction')
                }
                title={isSelf ? t('employees.cannotDeleteSelf') : t('employees.deleteAction')}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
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
        branchId: branchId === 'none' ? undefined : branchId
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

  return (
    <div className="flex flex-col gap-5 p-4 lg:p-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="size-4" />
              {t('employees.cardTitle')}
            </CardTitle>
            <CardDescription>{t('employees.cardDesc')}</CardDescription>
          </div>

          <Dialog
            open={open}
            onOpenChange={(v) => {
              setOpen(v);
              if (!v) resetForm();
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm" disabled={!isOnline}>
                <UserPlus className="size-4 mr-1.5" />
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
                      <Select value={branchId} onValueChange={setBranchId}>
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
        </CardHeader>

        <CardContent>
          <DataTable
            columns={employeeColumns}
            data={overview.employees}
            getRowId={(row) => row.id}
            searchPlaceholder={t('common.searchEmployeesPlaceholder')}
            emptyMessage={t('overview.emptyEmployees')}
          />
        </CardContent>
      </Card>

      {/* Employee Details Modal (compact & mobile-scrollable) */}
      <Dialog
        open={Boolean(detailEmployee)}
        onOpenChange={(v) => {
          if (!v) setDetailEmployee(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          {detailEmployee && (
            <>
              <DialogHeader className="gap-1 pr-6 text-left">
                <DialogTitle className="text-base">{t('employees.detailTitle')}</DialogTitle>
                <DialogDescription className="text-xs">
                  {t('employees.detailDesc', { name: detailEmployee.name })}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3">
                  <Avatar className="size-12 shrink-0 border border-border">
                    {detailEmployee.photoUrl && (
                      <AvatarImage src={detailEmployee.photoUrl} alt={detailEmployee.name} />
                    )}
                    <AvatarFallback className="text-sm font-medium">
                      {getInitials(detailEmployee.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{detailEmployee.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {detailEmployee.employeeCode}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0 capitalize text-[11px]">
                    {detailEmployee.employmentStatus}
                  </Badge>
                </div>

                <div className="grid gap-2 sm:grid-cols-2 text-xs">
                  <div className="rounded-md border border-border p-2.5 sm:col-span-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-muted-foreground">
                        {t('employees.createdUsername')}
                      </p>
                      <p className="truncate font-mono font-medium mt-0.5">
                        @{detailEmployee.username}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-7 shrink-0"
                      onClick={() => copyValue(detailEmployee.username, 'employees.copiedUsername')}
                      aria-label={t('employees.createdUsername')}
                    >
                      <Copy className="size-3.5" />
                    </Button>
                  </div>

                  <div className="rounded-md border border-border p-2.5 min-w-0">
                    <p className="text-[11px] text-muted-foreground">{t('common.email')}</p>
                    <p className="truncate font-medium mt-0.5">
                      {detailEmployee.email ?? t('employees.detailNotSet')}
                    </p>
                  </div>

                  <div className="rounded-md border border-border p-2.5 min-w-0">
                    <p className="text-[11px] text-muted-foreground">{t('common.phone')}</p>
                    <p className="truncate font-medium mt-0.5">
                      {detailEmployee.phone ?? t('employees.detailNotSet')}
                    </p>
                  </div>

                  <div className="rounded-md border border-border p-2.5">
                    <p className="text-[11px] text-muted-foreground">{t('common.billing')}</p>
                    <p className="font-medium mt-0.5">
                      {detailEmployee.countsForBilling
                        ? t('employees.seatCounted')
                        : t('employees.seatExcluded')}
                    </p>
                  </div>

                  <div className="rounded-md border border-border p-2.5">
                    <p className="text-[11px] text-muted-foreground">
                      {t('employees.detailJoined')}
                    </p>
                    <p className="font-medium mt-0.5">
                      {new Date(detailEmployee.joinedAt).toLocaleDateString(
                        locale === 'id' ? 'id-ID' : 'en-US',
                        { day: '2-digit', month: 'short', year: 'numeric' }
                      )}
                    </p>
                  </div>

                  <div className="rounded-md border border-border p-2.5 sm:col-span-2">
                    <p className="text-[11px] text-muted-foreground">{t('common.roles')}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {detailEmployee.roles.map((r) => (
                        <Badge key={r} variant="secondary" className="text-[11px]">
                          {r}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-md border border-border p-2.5 sm:col-span-2">
                    <p className="text-[11px] text-muted-foreground">{t('nav.branches')}</p>
                    <p className="font-medium mt-0.5">
                      {detailEmployee.branches.length > 0
                        ? detailEmployee.branches
                            .map((b) => `${b.branchName} (${b.branchCode})`)
                            .join(', ')
                        : t('common.none')}
                    </p>
                  </div>
                </div>
              </div>

              <DialogFooter className="pt-1.5 sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                  disabled={!isOnline || detailEmployee.userId === currentUserId}
                  onClick={() => setDeleteTarget(detailEmployee)}
                >
                  <Trash2 className="size-3.5 mr-1.5" />
                  {t('employees.deleteConfirm')}
                </Button>
                <Button type="button" size="sm" onClick={() => setDetailEmployee(null)}>
                  {t('common.done')}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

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
