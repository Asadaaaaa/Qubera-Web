import { useMemo, useState, type FormEvent } from 'react';
import { Copy, MailPlus, Search, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { apiCreateInvitation, type TenantOverviewData } from '@/lib/api';

interface EmployeesViewProps {
  token: string;
  companyId: string;
  overview: TenantOverviewData;
  isOnline: boolean;
  onRefresh: () => Promise<void>;
}

export function EmployeesView({
  token,
  companyId,
  overview,
  isOnline,
  onRefresh
}: EmployeesViewProps) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [roleSlug, setRoleSlug] = useState('employee');
  const [branchId, setBranchId] = useState<string>('none');
  const [submitting, setSubmitting] = useState(false);
  const [issuedToken, setIssuedToken] = useState<{ email: string; token: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return overview.employees;
    return overview.employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.username.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q)
    );
  }, [overview.employees, search]);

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
      toast.success(`Undangan dikirim ke ${created.email}`);
      setEmail('');
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal membuat undangan');
    } finally {
      setSubmitting(false);
    }
  }

  async function copyToken(value: string) {
    await navigator.clipboard.writeText(value);
    toast.success('Token undangan disalin');
  }

  return (
    <div className="flex flex-col gap-5 p-4 lg:p-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="size-4" />
              Pegawai & Undangan
            </CardTitle>
            <CardDescription>
              Kelola daftar pegawai aktif serta kirim undangan onboarding berbasis token.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative w-48 sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
              <Input
                placeholder="Cari nama/email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-8 text-xs"
              />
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
                  Undang Pegawai
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Undang Pegawai Baru</DialogTitle>
                  <DialogDescription>
                    Buat token undangan terikat ke perusahaan {overview.company.name}.
                  </DialogDescription>
                </DialogHeader>

                {issuedToken ? (
                  <div className="space-y-3 py-2">
                    <p className="text-sm">
                      Token undangan untuk <span className="font-medium">{issuedToken.email}</span> berhasil dibuat:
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
                    <p className="text-xs text-muted-foreground">
                      Simpan token ini — server hanya menyimpan hash SHA-256 di database. Pengiriman email otomatis tersedia di P1.
                    </p>
                    <DialogFooter>
                      <Button type="button" onClick={() => setOpen(false)}>
                        Selesai
                      </Button>
                    </DialogFooter>
                  </div>
                ) : (
                  <form onSubmit={handleInvite} className="grid gap-4 py-2">
                    <div className="grid gap-2">
                      <Label htmlFor="inv-email">Email Pegawai</Label>
                      <Input
                        id="inv-email"
                        type="email"
                        placeholder="pegawai@perusahaan.id"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label>Role</Label>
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
                      <Label>Cabang Penempatan (opsional)</Label>
                      <Select value={branchId} onValueChange={setBranchId}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Belum ditentukan</SelectItem>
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
                        Batal
                      </Button>
                      <Button type="submit" disabled={submitting}>
                        {submitting ? 'Membuat...' : 'Buat Undangan'}
                      </Button>
                    </DialogFooter>
                  </form>
                )}
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>

        <CardContent>
          <Tabs defaultValue="directory">
            <TabsList className="mb-3">
              <TabsTrigger value="directory">
                Direktori ({overview.employees.length})
              </TabsTrigger>
              <TabsTrigger value="invitations">
                Undangan ({overview.invitations.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="directory">
              <div className="rounded-md border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kode</TableHead>
                      <TableHead>Pegawai</TableHead>
                      <TableHead>Telepon</TableHead>
                      <TableHead>Cabang</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Billing</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((emp) => (
                      <TableRow key={emp.id}>
                        <TableCell className="font-mono text-xs">{emp.employeeCode}</TableCell>
                        <TableCell>
                          <div className="font-medium text-sm">{emp.name}</div>
                          <div className="text-xs text-muted-foreground">
                            @{emp.username} · {emp.email}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {emp.phone ?? '—'}
                        </TableCell>
                        <TableCell className="text-xs">
                          {emp.branches.map((b) => b.branchName).join(', ') || '—'}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {emp.roles.map((r) => (
                              <Badge key={r} variant="secondary" className="text-[11px]">
                                {r}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[11px]">
                            {emp.countsForBilling ? '1 Seat' : 'Dikecualikan'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="invitations">
              <div className="rounded-md border border-border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Berlaku Sampai</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {overview.invitations.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                          Belum ada undangan pegawai yang dikirim.
                        </TableCell>
                      </TableRow>
                    ) : (
                      overview.invitations.map((inv) => (
                        <TableRow key={inv.id}>
                          <TableCell className="font-medium">{inv.email}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-[11px]">
                              {inv.roleSlug}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize text-[11px]">
                              {inv.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {new Date(inv.expiresAt).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

