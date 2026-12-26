import { useMemo, useState, type FormEvent } from 'react';
import { Eye, KeyRound, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { RoleDetailDialog } from '@/components/entity-detail-dialogs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import { apiCreateRole, type RoleItem, type TenantOverviewData } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface RolesViewProps {
  token: string;
  companyId: string;
  overview: TenantOverviewData;
  isOnline: boolean;
  onRefresh: () => Promise<void>;
}

const roleCol = createDataTableColumnHelper<RoleItem>();

export function RolesView({ token, companyId, overview, isOnline, onRefresh }: RolesViewProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [detailRole, setDetailRole] = useState<RoleItem | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(['company:read']);
  const [submitting, setSubmitting] = useState(false);

  const columns = useMemo<Array<DataTableColumnDef<RoleItem>>>(
    () => [
      roleCol.accessor('slug', {
        id: 'slug',
        meta: { label: t('roles.slugLabel'), className: 'font-mono text-xs font-medium' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('roles.slugLabel')} />
        ),
        cell: (info) => info.getValue()
      }),
      roleCol.accessor('name', {
        id: 'name',
        meta: { label: t('common.name'), className: 'font-medium' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.name')} />
        ),
        cell: (info) => info.getValue()
      }),
      roleCol.accessor((row) => (row.isSystem ? t('common.system') : t('common.custom')), {
        id: 'type',
        meta: { label: t('common.type') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.type')} />
        ),
        cell: ({ row }) => (
          <Badge
            variant={row.original.isSystem ? 'secondary' : 'default'}
            className="text-[11px]"
          >
            {row.original.isSystem ? t('common.system') : t('common.custom')}
          </Badge>
        )
      }),
      roleCol.accessor((row) => row.permissions.length, {
        id: 'permissions',
        meta: { label: t('roles.colPermissions') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('roles.colPermissions')} />
        ),
        cell: (info) => (
          <Badge variant="outline" className="font-mono text-[11px] tabular-nums">
            {t('roles.permCount', { count: info.getValue() })}
          </Badge>
        )
      }),
      roleCol.accessor((row) => row.description ?? '', {
        id: 'description',
        meta: {
          label: t('roles.colDescription'),
          className: 'max-w-[260px] truncate text-xs text-muted-foreground'
        },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('roles.colDescription')} />
        ),
        cell: (info) => info.getValue() || '—'
      }),
      roleCol.display({
        id: 'actions',
        enableHiding: false,
        meta: {
          label: t('employees.colActions'),
          headerClassName: 'text-right w-[72px]',
          className: 'text-right'
        },
        header: () => <span>{t('employees.colActions')}</span>,
        cell: ({ row }) => (
          <DataTableRowActions
            actions={[
              {
                id: 'view',
                label: t('employees.viewDetails'),
                icon: <Eye className="size-3.5" />,
                onSelect: () => setDetailRole(row.original)
              }
            ]}
          />
        )
      })
    ],
    [t]
  );

  function togglePermission(key: string) {
    setSelectedPermissions((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  async function handleCreateRole(e: FormEvent) {
    e.preventDefault();
    if (selectedPermissions.length === 0) {
      toast.error(t('roles.minOnePermission'));
      return;
    }
    setSubmitting(true);
    try {
      await apiCreateRole(token, companyId, {
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        description: description.trim() || undefined,
        permissionKeys: selectedPermissions
      });
      toast.success(t('roles.createdToast', { name: name.trim() }));
      setName('');
      setSlug('');
      setDescription('');
      setSelectedPermissions(['company:read']);
      setOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('roles.createError'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 p-4 lg:p-6">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="size-4" />
              {t('roles.heading', { count: overview.roles.length })}
            </CardTitle>
            <CardDescription>{t('roles.subheading')}</CardDescription>
          </div>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" disabled={!isOnline}>
                <Plus className="mr-1.5 size-4" />
                {t('roles.addButton')}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader className="gap-1 pr-6 text-left">
                <DialogTitle className="text-base">{t('roles.dialogTitle')}</DialogTitle>
                <DialogDescription className="text-xs">
                  {t('roles.dialogDesc', { company: overview.company.name })}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateRole} className="grid gap-3 pt-1">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="grid gap-1">
                    <Label htmlFor="role-name" className="text-xs">
                      {t('roles.nameLabel')}
                    </Label>
                    <Input
                      id="role-name"
                      placeholder={t('roles.namePlaceholder')}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-8 text-xs"
                      required
                    />
                  </div>
                  <div className="grid gap-1">
                    <Label htmlFor="role-slug" className="text-xs">
                      {t('roles.slugLabel')}
                    </Label>
                    <Input
                      id="role-slug"
                      placeholder={t('roles.slugPlaceholder')}
                      value={slug}
                      onChange={(e) => setSlug(e.target.value.toLowerCase())}
                      className="h-8 font-mono text-xs"
                      required
                    />
                  </div>
                </div>
                <div className="grid gap-1">
                  <Label htmlFor="role-desc" className="text-xs">
                    {t('roles.descLabel')}
                  </Label>
                  <Input
                    id="role-desc"
                    placeholder={t('roles.descPlaceholder')}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label className="text-xs">
                    {t('roles.permissionsLabel', { count: selectedPermissions.length })}
                  </Label>
                  <div className="grid max-h-48 gap-2 overflow-y-auto rounded-md border border-border p-2.5">
                    {overview.permissionCatalog.map((perm) => (
                      <label
                        key={perm.id}
                        className="flex cursor-pointer items-start gap-2 text-xs"
                      >
                        <Checkbox
                          checked={selectedPermissions.includes(perm.key)}
                          onCheckedChange={() => togglePermission(perm.key)}
                        />
                        <div className="leading-tight">
                          <span className="font-mono font-medium">{perm.key}</span>
                          <p className="text-[11px] text-muted-foreground">{perm.description}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
                <DialogFooter className="pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setOpen(false)}
                  >
                    {t('common.cancel')}
                  </Button>
                  <Button type="submit" size="sm" disabled={submitting}>
                    {submitting ? t('common.saving') : t('roles.submitButton')}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent>
          <DataTable
            columns={columns}
            data={overview.roles}
            getRowId={(row) => row.id}
            onRowClick={(role) => setDetailRole(role)}
            searchPlaceholder={t('table.searchPlaceholder')}
            emptyMessage={t('table.noResults')}
          />
        </CardContent>
      </Card>

      <RoleDetailDialog
        role={detailRole}
        permissionCatalog={overview.permissionCatalog}
        onClose={() => setDetailRole(null)}
      />
    </div>
  );
}
