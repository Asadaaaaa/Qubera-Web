import { useMemo, useState, type FormEvent } from 'react';
import { Copy, MailPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  apiCreateInvitation,
  type EmployeeItem,
  type InvitationItem,
  type TenantOverviewData
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface EmployeesViewProps {
  token: string;
  companyId: string;
  overview: TenantOverviewData;
  isOnline: boolean;
  onRefresh: () => Promise<void>;
}

const employeeCol = createDataTableColumnHelper<EmployeeItem>();
const invitationCol = createDataTableColumnHelper<InvitationItem>();

export function EmployeesView({
  token,
  companyId,
  overview,
  isOnline,
  onRefresh
}: EmployeesViewProps) {
  const { locale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [roleSlug, setRoleSlug] = useState('employee');
  const [branchId, setBranchId] = useState<string>('none');
  const [submitting, setSubmitting] = useState(false);
  const [issuedToken, setIssuedToken] = useState<{ email: string; token: string } | null>(null);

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
      employeeCol.accessor((row) => `${row.name} @${row.username} ${row.email}`, {
        id: 'employee',
        meta: { label: t('nav.employees') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('nav.employees')} />
        ),
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-sm">{row.original.name}</div>
            <div className="text-xs text-muted-foreground">
              @{row.original.username} · {row.original.email}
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
      )
    ],
    [t]
  );

  const invitationColumns = useMemo<Array<DataTableColumnDef<InvitationItem>>>(
    () => [
      invitationCol.accessor('email', {
        id: 'email',
        meta: { label: t('common.email'), className: 'font-medium' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.email')} />
        ),
        cell: (info) => info.getValue()
      }),
      invitationCol.accessor('roleSlug', {
        id: 'roleSlug',
        meta: { label: t('common.role') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.role')} />
        ),
        cell: (info) => (
          <Badge variant="secondary" className="text-[11px]">
            {info.getValue()}
          </Badge>
        )
      }),
      invitationCol.accessor('status', {
        id: 'status',
        meta: { label: t('common.status') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('common.status')} />
        ),
        cell: (info) => (
          <Badge variant="outline" className="capitalize text-[11px]">
            {info.getValue()}
          </Badge>
        )
      }),
      invitationCol.accessor('expiresAt', {
        id: 'expiresAt',
        sortFn: 'datetime',
        meta: { label: t('employees.expiresAt'), className: 'text-xs text-muted-foreground' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('employees.expiresAt')} />
        ),
        cell: (info) =>
          new Date(info.getValue()).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
          })
      })
    ],
    [locale, t]
  );

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await apiCreateInvitation(token, companyId, {
        email: email.trim(),
        roleSlug,
        branchId: branchId === 'none' ? undefined : branchId
      });
      setIssuedToken({ email: created.email, token: created.invitationToken });
      toast.success(t('employees.invitedToast', { email: created.email }));
      setEmail('');
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('employees.inviteError'));
    } finally {
      setSubmitting(false);
    }
  }

  async function copyToken(value: string) {
    await navigator.clipboard.writeText(value);
    toast.success(t('employees.copiedToast'));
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
              if (!v) setIssuedToken(null);
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm" disabled={!isOnline}>
                <MailPlus className="size-4 mr-1.5" />
                {t('employees.inviteButton')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t('employees.dialogTitle')}</DialogTitle>
                <DialogDescription>
                  {t('employees.dialogDesc', { company: overview.company.name })}
                </DialogDescription>
              </DialogHeader>

              {issuedToken ? (
                <div className="space-y-3 py-2">
                  <p className="text-sm">
                    {t('employees.issuedMessage', { email: issuedToken.email })}
                  </p>
                  <div className="flex items-center gap-2">
                    <Input readOnly value={issuedToken.token} className="font-mono text-xs" />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => copyToken(issuedToken.token)}
                    >
                      <Copy className="size-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">{t('employees.issuedNote')}</p>
                  <DialogFooter>
                    <Button type="button" onClick={() => setOpen(false)}>
                      {t('common.done')}
                    </Button>
                  </DialogFooter>
                </div>
              ) : (
                <form onSubmit={handleInvite} className="grid gap-4 py-2">
                  <div className="grid gap-2">
                    <Label htmlFor="inv-email">{t('employees.emailLabel')}</Label>
                    <Input
                      id="inv-email"
                      type="email"
                      placeholder={t('employees.emailPlaceholder')}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>{t('common.role')}</Label>
                    <Select value={roleSlug} onValueChange={setRoleSlug}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {overview.roles.map((r) => (
                          <SelectItem key={r.id} value={r.slug}>
                            {r.name} ({r.slug})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>{t('employees.branchAssignLabel')}</Label>
                    <Select value={branchId} onValueChange={setBranchId}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{t('common.none')}</SelectItem>
                        {overview.branches.map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.name} ({b.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                      {t('common.cancel')}
                    </Button>
                    <Button type="submit" disabled={submitting}>
                      {submitting ? t('employees.creatingInvite') : t('employees.submitInvite')}
                    </Button>
                  </DialogFooter>
                </form>
              )}
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent>
          <Tabs defaultValue="directory">
            <TabsList className="mb-3">
              <TabsTrigger value="directory">
                {t('employees.tabDirectory', { count: overview.employees.length })}
              </TabsTrigger>
              <TabsTrigger value="invitations">
                {t('employees.tabInvitations', { count: overview.invitations.length })}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="directory">
              <DataTable
                columns={employeeColumns}
                data={overview.employees}
                getRowId={(row) => row.id}
                searchPlaceholder={t('common.searchEmployeesPlaceholder')}
                emptyMessage={t('overview.emptyEmployees')}
              />
            </TabsContent>

            <TabsContent value="invitations">
              <DataTable
                columns={invitationColumns}
                data={overview.invitations}
                getRowId={(row) => row.id}
                searchPlaceholder={t('table.searchPlaceholder')}
                emptyMessage={t('employees.emptyInvitations')}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
