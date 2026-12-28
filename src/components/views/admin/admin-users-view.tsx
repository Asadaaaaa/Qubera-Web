import { useCallback, useEffect, useMemo, useState } from 'react';
import { Copy, KeyRound, ShieldOff, UserCheck, Users } from 'lucide-react';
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
import {
  apiFetchPlatformUsers,
  apiResetPlatformUserPassword,
  apiUpdatePlatformUserStatus,
  type PlatformUserItem
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface AdminUsersViewProps {
  token: string;
  currentUserId: string;
  refreshKey?: number;
}

const col = createDataTableColumnHelper<PlatformUserItem>();

export function AdminUsersView({
  token,
  currentUserId,
  refreshKey = 0
}: AdminUsersViewProps) {
  const { locale, t } = useI18n();
  const [users, setUsers] = useState<PlatformUserItem[]>([]);
  const [resetInfo, setResetInfo] = useState<{
    username: string;
    temporaryPassword: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    try {
      const list = await apiFetchPlatformUsers(token);
      setUsers(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load users');
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshKey]);

  const formatDate = (value: string | null) => {
    if (!value) return '—';
    return new Date(value).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const columns = useMemo<Array<DataTableColumnDef<PlatformUserItem>>>(
    () => [
      col.accessor((r) => `${r.name} ${r.username} ${r.email ?? ''}`, {
        id: 'user',
        meta: { label: t('admin.colUser') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('admin.colUser')} />
        ),
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-medium text-sm">{row.original.name}</span>
              {row.original.isPlatformAdmin && (
                <Badge variant="default" className="text-[10px]">
                  Admin
                </Badge>
              )}
            </div>
            <div className="truncate text-[11px] text-muted-foreground">
              @{row.original.username}
              {row.original.email ? ` · ${row.original.email}` : ''}
            </div>
          </div>
        )
      }),
      col.accessor((r) => r.companies.map((c) => c.companyName).join(', '), {
        id: 'companies',
        meta: { label: t('admin.colCompanies'), className: 'text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('admin.colCompanies')} />
        ),
        cell: ({ row }) =>
          row.original.companies.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {row.original.companies.map((c) => (
                <Badge key={c.companyId} variant="secondary" className="text-[11px]">
                  {c.companyName}
                </Badge>
              ))}
            </div>
          ) : (
            <span className="text-muted-foreground">—</span>
          )
      }),
      col.accessor('lastLoginAt', {
        id: 'lastLogin',
        meta: { label: t('admin.colLastLogin'), className: 'text-xs text-muted-foreground' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('admin.colLastLogin')} />
        ),
        cell: (info) => formatDate(info.getValue())
      }),
      col.accessor((r) => (r.isActive ? 'active' : 'inactive'), {
        id: 'status',
        filterFn: 'multiValue',
        meta: { label: t('admin.colLoginStatus') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('admin.colLoginStatus')} />
        ),
        cell: ({ row }) => (
          <Badge variant="outline" className="text-[11px]">
            {row.original.isActive ? t('common.active') : t('common.inactive')}
          </Badge>
        )
      }),
      col.display({
        id: 'actions',
        enableHiding: false,
        meta: { label: t('common.actions'), headerClassName: 'text-right w-[68px]', className: 'text-right' },
        header: () => <span>{t('common.actions')}</span>,
        cell: ({ row }) => {
          const u = row.original;
          const isSelf = u.id === currentUserId;
          return (
            <DataTableRowActions
              actions={[
                {
                  id: 'toggle',
                  label: u.isActive ? t('admin.deactivateUser') : t('admin.activateUser'),
                  icon: u.isActive ? (
                    <ShieldOff className="size-3.5" />
                  ) : (
                    <UserCheck className="size-3.5" />
                  ),
                  disabled: isSelf,
                  onSelect: () => {
                    void apiUpdatePlatformUserStatus(token, u.id, !u.isActive)
                      .then(async () => {
                        toast.success(t('admin.userUpdatedToast'));
                        await loadData();
                      })
                      .catch((err) => toast.error(err instanceof Error ? err.message : 'Error'));
                  }
                },
                {
                  id: 'reset',
                  label: t('admin.resetPassword'),
                  icon: <KeyRound className="size-3.5" />,
                  separatorBefore: true,
                  onSelect: () => {
                    void apiResetPlatformUserPassword(token, u.id)
                      .then((res) =>
                        setResetInfo({
                          username: res.username,
                          temporaryPassword: res.temporaryPassword
                        })
                      )
                      .catch((err) => toast.error(err instanceof Error ? err.message : 'Error'));
                  }
                }
              ]}
            />
          );
        }
      })
    ],
    [currentUserId, locale, loadData, t, token]
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 p-4 lg:p-6">
      <Card>
        <CardHeader className="space-y-1">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="size-4" />
            {t('admin.usersTitle')}
          </CardTitle>
          <CardDescription>{t('admin.usersDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable columns={columns} data={users} getRowId={(r) => r.id} />
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(resetInfo)}
        onOpenChange={(v) => {
          if (!v) setResetInfo(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader className="gap-1 pr-6 text-left">
            <DialogTitle className="text-base">{t('admin.tempPasswordTitle')}</DialogTitle>
            <DialogDescription className="text-xs">
              {t('admin.tempPasswordDesc', { username: resetInfo?.username ?? '' })}
            </DialogDescription>
          </DialogHeader>
          {resetInfo && (
            <div className="flex items-center gap-2 pt-1">
              <Input
                readOnly
                value={resetInfo.temporaryPassword}
                className="h-8 font-mono text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8 shrink-0"
                onClick={() => {
                  void navigator.clipboard.writeText(resetInfo.temporaryPassword);
                  toast.success(t('employees.copiedPassword'));
                }}
              >
                <Copy className="size-3.5" />
              </Button>
            </div>
          )}
          <DialogFooter className="pt-2">
            <Button type="button" size="sm" onClick={() => setResetInfo(null)}>
              {t('common.done')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
