import { useEffect, useState } from 'react';
import { Copy, GitBranch, KeyRound, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { BranchItem, EmployeeItem, PermissionCatalogItem, RoleItem, ShiftItem } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

export function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'U'
  );
}

interface EmployeeDetailDialogProps {
  employee: EmployeeItem | null;
  onClose: () => void;
  shifts?: ShiftItem[];
  canAssignShift?: boolean;
  onAssignShift?: (employeeId: string, shiftId: string | null) => Promise<void>;
  canDelete?: boolean;
  deleteDisabled?: boolean;
  onRequestDelete?: (employee: EmployeeItem) => void;
}

export function EmployeeDetailDialog({
  employee,
  onClose,
  shifts = [],
  canAssignShift = false,
  onAssignShift,
  canDelete = false,
  deleteDisabled = false,
  onRequestDelete
}: EmployeeDetailDialogProps) {
  const { locale, t } = useI18n();
  const [selectedShiftId, setSelectedShiftId] = useState<string>('none');
  const [savingShift, setSavingShift] = useState(false);

  useEffect(() => {
    setSelectedShiftId(employee?.shiftId ?? 'none');
  }, [employee]);

  async function handleShiftChange(value: string) {
    setSelectedShiftId(value);
    if (!employee || !onAssignShift) return;
    setSavingShift(true);
    try {
      await onAssignShift(employee.id, value === 'none' ? null : value);
    } finally {
      setSavingShift(false);
    }
  }

  async function copyUsername(value: string) {
    await navigator.clipboard.writeText(value);
    toast.success(t('employees.copiedUsername'));
  }

  return (
    <Dialog
      open={Boolean(employee)}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        {employee && (
          <>
            <DialogHeader className="gap-1 pr-6 text-left">
              <DialogTitle className="text-base">{t('employees.detailTitle')}</DialogTitle>
              <DialogDescription className="text-xs">
                {t('employees.detailDesc', { name: employee.name })}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3">
                <Avatar className="size-12 shrink-0 border border-border">
                  {employee.photoUrl && (
                    <AvatarImage src={employee.photoUrl} alt={employee.name} />
                  )}
                  <AvatarFallback className="text-sm font-medium">
                    {getInitials(employee.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{employee.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {employee.employeeCode}
                  </p>
                </div>
                <Badge variant="outline" className="shrink-0 capitalize text-[11px]">
                  {employee.employmentStatus}
                </Badge>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 text-xs">
                <div className="flex items-center justify-between gap-2 rounded-md border border-border p-2.5 sm:col-span-2">
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted-foreground">
                      {t('employees.createdUsername')}
                    </p>
                    <p className="mt-0.5 truncate font-mono font-medium">@{employee.username}</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-7 shrink-0"
                    onClick={() => void copyUsername(employee.username)}
                    aria-label={t('employees.createdUsername')}
                  >
                    <Copy className="size-3.5" />
                  </Button>
                </div>

                <div className="min-w-0 rounded-md border border-border p-2.5">
                  <p className="text-[11px] text-muted-foreground">{t('common.email')}</p>
                  <p className="mt-0.5 truncate font-medium">
                    {employee.email ?? t('employees.detailNotSet')}
                  </p>
                </div>

                <div className="min-w-0 rounded-md border border-border p-2.5">
                  <p className="text-[11px] text-muted-foreground">{t('common.phone')}</p>
                  <p className="mt-0.5 truncate font-medium">
                    {employee.phone ?? t('employees.detailNotSet')}
                  </p>
                </div>

                <div className="rounded-md border border-border p-2.5">
                  <p className="text-[11px] text-muted-foreground">{t('common.billing')}</p>
                  <p className="mt-0.5 font-medium">
                    {employee.countsForBilling
                      ? t('employees.seatCounted')
                      : t('employees.seatExcluded')}
                  </p>
                </div>

                <div className="rounded-md border border-border p-2.5">
                  <p className="text-[11px] text-muted-foreground">
                    {t('employees.detailJoined')}
                  </p>
                  <p className="mt-0.5 font-medium">
                    {new Date(employee.joinedAt).toLocaleDateString(
                      locale === 'id' ? 'id-ID' : 'en-US',
                      { day: '2-digit', month: 'short', year: 'numeric' }
                    )}
                  </p>
                </div>

                <div className="rounded-md border border-border p-2.5 sm:col-span-2">
                  <p className="text-[11px] text-muted-foreground">{t('common.roles')}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {employee.roles.map((r) => (
                      <Badge key={r} variant="secondary" className="text-[11px]">
                        {r}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="rounded-md border border-border p-2.5 sm:col-span-2">
                  <p className="text-[11px] text-muted-foreground">{t('nav.branches')}</p>
                  <p className="mt-0.5 font-medium">
                    {employee.branches.length > 0
                      ? employee.branches
                          .map((b) => `${b.branchName} (${b.branchCode})`)
                          .join(', ')
                      : t('common.none')}
                  </p>
                </div>

                <div className="rounded-md border border-border p-2.5 sm:col-span-2 space-y-1.5">
                  <p className="text-[11px] text-muted-foreground">{t('attendance.assignedShift')}</p>
                  {canAssignShift && onAssignShift && shifts.length > 0 ? (
                    <Select
                      value={selectedShiftId}
                      disabled={savingShift}
                      onValueChange={(v) => void handleShiftChange(v)}
                    >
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
                  ) : (
                    <p className="font-medium">
                      {employee.shiftName
                        ? `${employee.shiftName} (${employee.shiftCode})`
                        : t('attendance.noShift')}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <DialogFooter
              className={`pt-1.5 ${canDelete ? 'sm:justify-between' : 'sm:justify-end'}`}
            >
              {canDelete && onRequestDelete && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  disabled={deleteDisabled}
                  onClick={() => onRequestDelete(employee)}
                >
                  <Trash2 className="mr-1.5 size-3.5" />
                  {t('employees.deleteConfirm')}
                </Button>
              )}
              <Button type="button" size="sm" onClick={onClose}>
                {t('common.done')}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface BranchDetailDialogProps {
  branch: BranchItem | null;
  assignedEmployeeCount: number;
  onClose: () => void;
}

export function BranchDetailDialog({
  branch,
  assignedEmployeeCount,
  onClose
}: BranchDetailDialogProps) {
  const { locale, t } = useI18n();

  return (
    <Dialog
      open={Boolean(branch)}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        {branch && (
          <>
            <DialogHeader className="gap-1 pr-6 text-left">
              <DialogTitle className="text-base">{t('branches.detailTitle')}</DialogTitle>
              <DialogDescription className="text-xs">
                {t('branches.detailDesc', { name: branch.name })}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
                  <GitBranch className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold">{branch.name}</p>
                    {branch.isHeadquarters && (
                      <Badge variant="default" className="shrink-0 text-[10px]">
                        {t('common.hq')}
                      </Badge>
                    )}
                  </div>
                  <p className="font-mono text-xs text-muted-foreground">{branch.code}</p>
                </div>
                <Badge variant="outline" className="shrink-0 text-[11px]">
                  {branch.isActive ? t('common.active') : t('common.inactive')}
                </Badge>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 text-xs">
                <div className="rounded-md border border-border p-2.5">
                  <p className="text-[11px] text-muted-foreground">{t('common.timezone')}</p>
                  <p className="mt-0.5 font-mono font-medium">{branch.timezone}</p>
                </div>

                <div className="rounded-md border border-border p-2.5">
                  <p className="text-[11px] text-muted-foreground">
                    {t('branches.detailEmployees')}
                  </p>
                  <p className="mt-0.5 font-medium tabular-nums">{assignedEmployeeCount}</p>
                </div>

                <div className="rounded-md border border-border p-2.5 sm:col-span-2">
                  <p className="text-[11px] text-muted-foreground">{t('common.address')}</p>
                  <p className="mt-0.5 font-medium">
                    {branch.address ?? t('common.notFilled')}
                  </p>
                </div>

                <div className="rounded-md border border-border p-2.5 sm:col-span-2">
                  <p className="text-[11px] text-muted-foreground">
                    {t('branches.detailCreated')}
                  </p>
                  <p className="mt-0.5 font-medium">
                    {new Date(branch.createdAt).toLocaleDateString(
                      locale === 'id' ? 'id-ID' : 'en-US',
                      { day: '2-digit', month: 'short', year: 'numeric' }
                    )}
                  </p>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-1.5">
              <Button type="button" size="sm" onClick={onClose}>
                {t('common.done')}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface RoleDetailDialogProps {
  role: RoleItem | null;
  companyName: string;
  permissionCatalog: PermissionCatalogItem[];
  onClose: () => void;
}

export function RoleDetailDialog({
  role,
  companyName,
  permissionCatalog,
  onClose
}: RoleDetailDialogProps) {
  const { t } = useI18n();
  const catalogByKey = new Map(permissionCatalog.map((p) => [p.key, p]));

  return (
    <Dialog
      open={Boolean(role)}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        {role && (
          <>
            <DialogHeader className="gap-1 pr-6 text-left">
              <DialogTitle className="text-base">{t('roles.detailTitle')}</DialogTitle>
              <DialogDescription className="text-xs">
                {t('roles.detailDesc', { name: role.name })}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 pt-1">
              <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
                  <KeyRound className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{role.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">{role.slug}</p>
                </div>
              </div>

              <div className="rounded-md border border-border p-2.5 text-xs">
                <p className="text-[11px] text-muted-foreground">{t('roles.colCreatedBy')}</p>
                <p className="mt-0.5 font-medium">
                  {role.isSystem ? t('common.system') : companyName}
                </p>
              </div>

              {role.description && (
                <div className="rounded-md border border-border p-2.5 text-xs">
                  <p className="text-[11px] text-muted-foreground">{t('roles.colDescription')}</p>
                  <p className="mt-0.5 leading-relaxed">{role.description}</p>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="text-xs font-medium">
                  {t('roles.detailPermissions', { count: role.permissions.length })}
                </p>
                <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-md border border-border p-2.5">
                  {role.permissions.map((permKey) => {
                    const meta = catalogByKey.get(permKey);
                    return (
                      <div
                        key={permKey}
                        className="rounded border border-border/70 bg-muted/25 px-2.5 py-1.5 text-xs"
                      >
                        <p className="font-mono font-medium">{permKey}</p>
                        {meta?.description && (
                          <p className="mt-0.5 text-[11px] text-muted-foreground leading-snug">
                            {meta.description}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <DialogFooter className="pt-1.5">
              <Button type="button" size="sm" onClick={onClose}>
                {t('common.done')}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
