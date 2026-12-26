import { Building2, KeyRound, Mail, Wallet } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { formatIdr, type TenantOverviewData } from '@/lib/api';

interface SectionCardsProps {
  overview: TenantOverviewData;
}

export function SectionCards({ overview }: SectionCardsProps) {
  const activeSeats = overview.employees.filter((e) => e.countsForBilling).length;
  const billedSeats = Math.max(5, activeSeats);
  const monthlyEstimate = billedSeats * 15000;
  const pendingInvitations = overview.invitations.filter((i) => i.status === 'pending').length;

  return (
    <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 sm:grid-cols-2 xl:grid-cols-4">
      <Card>
        <CardHeader>
          <CardDescription>Cabang Aktif</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {overview.branches.length}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="gap-1">
              <Building2 className="size-3" />
              Live
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
          <div className="font-medium text-foreground">
            {overview.branches.filter((b) => b.isHeadquarters).length} Kantor Pusat (HQ)
          </div>
          <div>Siap dipetakan titik lokasi radius (P1)</div>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription>Pegawai Terdaftar</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {overview.employees.length}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="gap-1">
              <Mail className="size-3" />
              {pendingInvitations} pending
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
          <div className="font-medium text-foreground">
            {activeSeats} seat terhitung billing
          </div>
          <div>Owner dan manager termasuk hitungan seat</div>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription>Role & Matriks RBAC</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {overview.roles.length}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="gap-1">
              <KeyRound className="size-3" />
              {overview.permissionCatalog.length} izin
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
          <div className="font-medium text-foreground">
            {overview.roles.filter((r) => !r.isSystem).length} role kustom perusahaan
          </div>
          <div>Mendukung override grant/deny per user</div>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription>Estimasi Tagihan / Bulan</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {formatIdr(monthlyEstimate)}
          </CardTitle>
          <CardAction>
            <Badge variant="secondary" className="gap-1 uppercase text-[10px]">
              <Wallet className="size-3" />
              {overview.company.subscriptionStatus}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 text-xs text-muted-foreground">
          <div className="font-medium text-foreground">
            {billedSeats} seat × Rp15.000
          </div>
          <div>Minimum tagihan 5 seat · Midtrans (P1)</div>
        </CardFooter>
      </Card>
    </div>
  );
}

