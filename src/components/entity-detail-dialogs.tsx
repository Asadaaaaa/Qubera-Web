import { useEffect, useState } from 'react';
import { Copy, GitBranch, KeyRound, MapPin, Star, Trash2 } from 'lucide-react';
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
import type {
  AttendanceLocationItem,
  BranchItem,
  EmployeeItem,
  PermissionCatalogItem,
  RoleItem,
  ShiftItem
} from '@/lib/api';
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
  branches?: BranchItem[];
  allLocations?: AttendanceLocationItem[];
  shifts?: ShiftItem[];
  canEditAssignments?: boolean;
  onUpdateAssignments?: (
    employeeId: string,
    payload: {
      branchIds: string[];
      primaryBranchId: string | null;
      locationIds: string[];
      primaryLocationId: string | null;
      shiftId: string | null;
    }
  ) => Promise<void>;
  canDelete?: boolean;
  deleteDisabled?: boolean;
  onRequestDelete?: (employee: EmployeeItem) => void;
}

export function EmployeeDetailDialog({
  employee,
  onClose,
  branches = [],
  allLocations = [],
  shifts = [],
  canEditAssignments = false,
  onUpdateAssignments,
  canDelete = false,
  deleteDisabled = false,
  onRequestDelete
}: EmployeeDetailDialogProps) {
  const { locale, t } = useI18n();
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
  const [selectedLocationIds, setSelectedLocationIds] = useState<string[]>([]);
  const [primaryLocationId, setPrimaryLocationId] = useState<string | null>(null);
  const [selectedShiftId, setSelectedShiftId] = useState<string>('none');
  const [savingAssignments, setSavingAssignments] = useState(false);

  useEffect(() => {
    if (!employee) return;
    setSelectedBranchIds(employee.branches.map((b) => b.branchId));
    const locs = employee.locations ?? [];
    setSelectedLocationIds(locs.map((l) => l.locationId));
    const primary = locs.find((l) => l.isPrimary)?.locationId ?? locs[0]?.locationId ?? null;
    setPrimaryLocationId(primary);
    setSelectedShiftId(employee.shiftId ?? 'none');
  }, [employee]);

  const filteredLocations = allLocations.filter((loc) =>
    selectedBranchIds.includes(loc.branchId)
  );

  function toggleBranch(branchId: string) {
    setSelectedBranchIds((prev) => {
      const exists = prev.includes(branchId);
      const next = exists ? prev.filter((id) => id !== branchId) : [...prev, branchId];
      if (exists) {
        const removedLocIds = new Set(
          allLocations.filter((l) => l.branchId === branchId).map((l) => l.id)
        );
        setSelectedLocationIds((locPrev) => {
          const locNext = locPrev.filter((id) => !removedLocIds.has(id));
          if (primaryLocationId && removedLocIds.has(primaryLocationId)) {
            setPrimaryLocationId(locNext[0] ?? null);
          }
          return locNext;
        });
      }
      return next;
    });
  }

  function toggleLocation(locationId: string) {
    setSelectedLocationIds((prev) => {
      const exists = prev.includes(locationId);
      const next = exists ? prev.filter((id) => id !== locationId) : [...prev, locationId];
      if (exists && primaryLocationId === locationId) {
        setPrimaryLocationId(next[0] ?? null);
      } else if (!exists && !primaryLocationId) {
        setPrimaryLocationId(locationId);
      }
      return next;
    });
  }

  async function handleSaveAssignments() {
    if (!employee || !onUpdateAssignments) return;
    setSavingAssignments(true);
    try {
      const validLocationIds = selectedLocationIds.filter((id) =>
        filteredLocations.some((l) => l.id === id)
      );
      const effectivePrimaryLoc =
        primaryLocationId && validLocationIds.includes(primaryLocationId)
          ? primaryLocationId
          : (validLocationIds[0] ?? null);
      const primaryLocObj = effectivePrimaryLoc
        ? allLocations.find((l) => l.id === effectivePrimaryLoc)
        : undefined;
      const primaryBranchId =
        primaryLocObj && selectedBranchIds.includes(primaryLocObj.branchId)
          ? primaryLocObj.branchId
          : (selectedBranchIds[0] ?? null);

      await onUpdateAssignments(employee.id, {
        branchIds: selectedBranchIds,
        primaryBranchId,
        locationIds: validLocationIds,
        primaryLocationId: effectivePrimaryLoc,
        shiftId: selectedShiftId === 'none' ? null : selectedShiftId
      });
    } finally {
      setSavingAssignments(false);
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

                <div className="rounded-md border border-border p-2.5 sm:col-span-2 space-y-2">
                  <p className="text-[11px] text-muted-foreground">
                    {t('attendance.branchesAssignLabel')}
                  </p>
                  {canEditAssignments && onUpdateAssignments && branches.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {branches.map((b) => {
                        const checked = selectedBranchIds.includes(b.id);
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => toggleBranch(b.id)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                              checked
                                ? 'border-foreground bg-foreground text-background'
                                : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                          >
                            <GitBranch className="size-3" />
                            <span>
                              {b.name} ({b.code})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="font-medium">
                      {employee.branches.length > 0
                        ? employee.branches
                            .map((b) => `${b.branchName} (${b.branchCode})`)
                            .join(', ')
                        : t('common.none')}
                    </p>
                  )}
                </div>

                <div className="rounded-md border border-border p-2.5 sm:col-span-2 space-y-2">
                  <p className="text-[11px] text-muted-foreground">
                    {t('attendance.locationsAssignLabel')}
                  </p>
                  {canEditAssignments && onUpdateAssignments ? (
                    selectedBranchIds.length === 0 || filteredLocations.length === 0 ? (
                      <p className="text-[11px] text-muted-foreground">
                        {t('attendance.locationsEmptyForBranch')}
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {filteredLocations.map((loc) => {
                          const checked = selectedLocationIds.includes(loc.id);
                          const isPrimary = checked && primaryLocationId === loc.id;
                          return (
                            <div
                              key={loc.id}
                              className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 transition-colors ${
                                checked ? 'border-foreground/40 bg-muted/40' : 'border-border'
                              }`}
                            >
                              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleLocation(loc.id)}
                                  className="size-3.5 accent-foreground"
                                />
                                <MapPin className="size-3 shrink-0 text-muted-foreground" />
                                <span className="truncate font-medium">
                                  {loc.name}
                                </span>
                                <span className="shrink-0 text-[10px] text-muted-foreground">
                                  {loc.branchCode}
                                </span>
                              </label>
                              {checked && (
                                <Button
                                  type="button"
                                  variant={isPrimary ? 'default' : 'outline'}
                                  size="sm"
                                  className="h-6 gap-1 px-2 text-[10px] shrink-0"
                                  onClick={() => setPrimaryLocationId(loc.id)}
                                >
                                  <Star className={`size-2.5 ${isPrimary ? 'fill-current' : ''}`} />
                                  {isPrimary
                                    ? t('attendance.primaryBadge')
                                    : t('attendance.setPrimary')}
                                </Button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )
                  ) : (employee.locations?.length ?? 0) > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {(employee.locations ?? []).map((l) => (
                        <Badge
                          key={l.locationId}
                          variant={l.isPrimary ? 'default' : 'secondary'}
                          className="text-[11px]"
                        >
                          {l.locationName}
                          {l.isPrimary ? ` · ${t('attendance.primaryBadge')}` : ''}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="font-medium">{t('common.none')}</p>
                  )}
                </div>

                <div className="rounded-md border border-border p-2.5 sm:col-span-2 space-y-1.5">
                  <p className="text-[11px] text-muted-foreground">{t('attendance.assignedShift')}</p>
                  {canEditAssignments && onUpdateAssignments && shifts.length > 0 ? (
                    <Select
                      value={selectedShiftId}
                      disabled={savingAssignments}
                      onValueChange={setSelectedShiftId}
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
                  disabled={deleteDisabled || savingAssignments}
                  onClick={() => onRequestDelete(employee)}
                >
                  <Trash2 className="mr-1.5 size-3.5" />
                  {t('employees.deleteConfirm')}
                </Button>
              )}
              <div className="flex items-center gap-2">
                {canEditAssignments && onUpdateAssignments && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={savingAssignments}
                    onClick={() => void handleSaveAssignments()}
                  >
                    {savingAssignments ? t('common.saving') : t('attendance.saveAssignmentsBtn')}
                  </Button>
                )}
                <Button
                  type="button"
                  variant={canEditAssignments && onUpdateAssignments ? 'outline' : 'default'}
                  size="sm"
                  disabled={savingAssignments}
                  onClick={onClose}
                >
                  {t('common.done')}
                </Button>
              </div>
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
