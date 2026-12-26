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

interface RolesViewProps {
  token: string;
  companyId: string;
  overview: TenantOverviewData;
  isOnline: boolean;
  onRefresh: () => Promise<void>;
}

export function RolesView({ token, companyId, overview, isOnline, onRefresh }: RolesViewProps) {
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
      toast.error('Pilih minimal 1 permission.');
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
      toast.success(`Role "${name.trim()}" berhasil dibuat`);
      setName('');
      setSlug('');
      setDescription('');
      setSelectedPermissions(['company:read']);
      setOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal membuat role');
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
            Matriks Role & Hak Akses ({overview.roles.length})
          </h2>
          <p className="text-xs text-muted-foreground">
            Setiap perusahaan memiliki daftar role terpisah. Admin platform tetap dipisahkan di tabel platform_admins.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" disabled={!isOnline}>
              <Plus className="size-4 mr-1.5" />
              Role Kustom
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Buat Role Kustom</DialogTitle>
              <DialogDescription>
                Tambahkan role baru beserta kombinasi izin spesifik untuk {overview.company.name}.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateRole} className="grid gap-4 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="role-name">Nama Role</Label>
                  <Input
                    id="role-name"
                    placeholder="Supervisor Lapangan"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="role-slug">Slug</Label>
                  <Input
                    id="role-slug"
                    placeholder="field_supervisor"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase())}
                    required
                  />
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="role-desc">Deskripsi (opsional)</Label>
                <Input
                  id="role-desc"
                  placeholder="Dapat menyetujui absen cabang"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label>Daftar Izin ({selectedPermissions.length} dipilih)</Label>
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
                  Batal
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Role'}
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
                  {role.isSystem ? 'Sistem' : 'Kustom'}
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

