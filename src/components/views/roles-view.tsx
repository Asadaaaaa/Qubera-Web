import { useState, type FormEvent } from 'react';
import { KeyRound, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import { apiCreateRole, type TenantOverviewData } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface RolesViewProps {
  token: string;
  companyId: string;
  overview: TenantOverviewData;
  isOnline: boolean;
  onRefresh: () => Promise<void>;
}

export function RolesView({ token, companyId, overview, isOnline, onRefresh }: RolesViewProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(['company:read']);
  const [submitting, setSubmitting] = useState(false);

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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <KeyRound className="size-4" />
            {t('roles.heading', { count: overview.roles.length })}
          </h2>
          <p className="text-xs text-muted-foreground">{t('roles.subheading')}</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" disabled={!isOnline}>
              <Plus className="size-4 mr-1.5" />
              {t('roles.addButton')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t('roles.dialogTitle')}</DialogTitle>
              <DialogDescription>
                {t('roles.dialogDesc', { company: overview.company.name })}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateRole} className="grid gap-4 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="role-name">{t('roles.nameLabel')}</Label>
                  <Input
                    id="role-name"
                    placeholder={t('roles.namePlaceholder')}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="role-slug">{t('roles.slugLabel')}</Label>
                  <Input
                    id="role-slug"
                    placeholder={t('roles.slugPlaceholder')}
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase())}
                    required
                  />
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="role-desc">{t('roles.descLabel')}</Label>
                <Input
                  id="role-desc"
                  placeholder={t('roles.descPlaceholder')}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label>
                  {t('roles.permissionsLabel', { count: selectedPermissions.length })}
                </Label>
                <div className="grid gap-2 rounded-md border border-border p-3 max-h-56 overflow-y-auto">
                  {overview.permissionCatalog.map((perm) => (
                    <label
                      key={perm.id}
                      className="flex items-start gap-2.5 text-xs cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedPermissions.includes(perm.key)}
                        onCheckedChange={() => togglePermission(perm.key)}
                      />
                      <div className="leading-tight">
                        <span className="font-mono font-medium">{perm.key}</span>
                        <p className="text-muted-foreground">{perm.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? t('common.saving') : t('roles.submitButton')}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {overview.roles.map((role) => (
          <Card key={role.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-sm">{role.name}</CardTitle>
                  <CardDescription className="font-mono text-xs">{role.slug}</CardDescription>
                </div>
                <Badge variant={role.isSystem ? 'secondary' : 'default'} className="text-[10px]">
                  {role.isSystem ? t('common.system') : t('common.custom')}
                </Badge>
              </div>
              {role.description && (
                <p className="text-xs text-muted-foreground pt-1">{role.description}</p>
              )}
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {role.permissions.map((permKey) => (
                  <Badge key={permKey} variant="outline" className="font-mono text-[10px]">
                    {permKey}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
