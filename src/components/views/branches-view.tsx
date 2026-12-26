import { useState, type FormEvent } from 'react';
import { GitBranch, Plus } from 'lucide-react';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { apiCreateBranch, type TenantOverviewData } from '@/lib/api';

interface BranchesViewProps {
  token: string;
  companyId: string;
  overview: TenantOverviewData;
  isOnline: boolean;
  onRefresh: () => Promise<void>;
}

export function BranchesView({
  token,
  companyId,
  overview,
  isOnline,
  onRefresh
}: BranchesViewProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiCreateBranch(token, companyId, {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        address: address.trim() || undefined
      });
      toast.success(`Cabang "${name.trim()}" berhasil ditambahkan`);
      setName('');
      setCode('');
      setAddress('');
      setOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menambah cabang');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 p-4 lg:p-6">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-base flex items-center gap-2">
              <GitBranch className="size-4" />
              Daftar Cabang ({overview.branches.length})
            </CardTitle>
            <CardDescription>
              Setiap cabang nantinya dapat memiliki beberapa titik lokasi absen (radius GPS, QR dinamis, dan IP WiFi) di P1.
            </CardDescription>
          </div>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" disabled={!isOnline}>
                <Plus className="size-4 mr-1.5" />
                Tambah Cabang
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Tambah Cabang Baru</DialogTitle>
                <DialogDescription>
                  Cabang akan ditambahkan khusus ke perusahaan {overview.company.name}.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="grid gap-4 py-2">
                <div className="grid gap-2">
                  <Label htmlFor="branch-name">Nama Cabang</Label>
                  <Input
                    id="branch-name"
                    placeholder="Cabang Bandung"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="branch-code">Kode Cabang (Unik)</Label>
                  <Input
                    id="branch-code"
                    placeholder="BDG"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="branch-address">Alamat (opsional)</Label>
                  <Input
                    id="branch-address"
                    placeholder="Jl. Dago No. 10, Bandung"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Batal
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? 'Menyimpan...' : 'Simpan Cabang'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kode</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>Alamat</TableHead>
                  <TableHead>Zona Waktu</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overview.branches.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-mono text-xs font-medium">{b.code}</TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <span>{b.name}</span>
                        {b.isHeadquarters && (
                          <Badge variant="default" className="text-[10px]">
                            HQ
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {b.address ?? '—'}
                    </TableCell>
                    <TableCell className="text-xs font-mono">{b.timezone}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[11px]">
                        {b.isActive ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

