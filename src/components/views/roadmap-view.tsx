import {
  Bell,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Megaphone,
  Settings,
  Wallet
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatIdr, type TenantOverviewData } from '@/lib/api';
import type { NavSection } from '@/components/app-sidebar';

interface RoadmapViewProps {
  section: Extract<
    NavSection,
    'attendance' | 'payroll' | 'billing' | 'inbox' | 'announcements' | 'settings'
  >;
  overview: TenantOverviewData;
}

const config = {
  attendance: {
    icon: CalendarClock,
    badge: 'Roadmap P1',
    title: 'Modul Kehadiran Multi-Titik',
    description:
      'Satu cabang dapat memiliki banyak titik absen dengan radius GPS, foto selfie, verifikasi opsional QR & WiFi IP, serta alur approval luar kantor.',
    items: [
      'branch_locations: koordinat, radius meter, toggle foto wajib',
      'location_ips: whitelist IP WiFi kantor (opsional multiselect dengan QR)',
      'attendances & attendance_logs: wajib online saat clock-in/out',
      'approvals: alasan + foto wajib saat berada di luar radius'
    ]
  },
  payroll: {
    icon: Wallet,
    badge: 'Roadmap P2',
    title: 'Modul Penggajian, BPJS & PPh 21',
    description:
      'Perhitungan gaji bulanan berbasis snapshot untuk menjaga integritas riwayat slip gaji saat aturan pajak atau komponen berubah.',
    items: [
      'salary_components & employee_salaries',
      'payroll_periods & proses kalkulasi bulanan',
      'BPJS Kesehatan / Ketenagakerjaan & PPh 21 (verifikasi ahli sebelum rilis)',
      'payslips & payslip_items dengan snapshot permanen'
    ]
  },
  inbox: {
    icon: Bell,
    badge: 'Roadmap P1',
    title: 'Inbox Notifikasi & Approval',
    description: 'Pusat notifikasi permintaan approval luar kantor, cuti, dan pembaruan status pengajuan.',
    items: [
      'Tabel notifications per user & tenant',
      'Filter belum dibaca & tindak lanjut approval cepat'
    ]
  },
  announcements: {
    icon: Megaphone,
    badge: 'Roadmap P1',
    title: 'Pengumuman Perusahaan & Cabang',
    description: 'Distribusi informasi resmi dari admin ke seluruh perusahaan atau cabang tertentu.',
    items: [
      'Tabel announcements dengan target company atau branch',
      'Pelacakan konfirmasi baca via announcement_reads'
    ]
  },
  settings: {
    icon: Settings,
    badge: 'Aktif (P0)',
    title: 'Profil & Kebijakan Workspace',
    description: 'Ringkasan metadata tenant aktif dan kebijakan keamanan sesi.',
    items: [
      'Isolasi data per perusahaan via X-Company-Id & filter company_id di PostgreSQL',
      'Offline PWA hanya baca; cache dibersihkan otomatis saat logout',
      'Password di-hash dengan Argon2id (Bun.password) dan refresh token dirotasi setiap pemakaian'
    ]
  }
};

export function RoadmapView({ section, overview }: RoadmapViewProps) {
  if (section === 'billing') {
    const activeSeats = overview.employees.filter((e) => e.countsForBilling).length;
    const billedSeats = Math.max(5, activeSeats);
    const total = billedSeats * 15000;

    return (
      <div className="grid gap-5 p-4 lg:p-6 max-w-3xl">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="size-4" />
                Ringkasan Tagihan Bulanan
              </CardTitle>
              <Badge variant="secondary" className="uppercase text-[10px]">
                {overview.company.subscriptionStatus}
              </Badge>
            </div>
            <CardDescription>
              Kalkulasi langsung dari jumlah pegawai aktif di database. Integrasi Midtrans Snap & webhook idempotent disiapkan pada P1.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="rounded-lg border border-border p-3.5">
                <p className="text-xs text-muted-foreground">Pegawai Terhitung</p>
                <p className="text-2xl font-semibold tabular-nums mt-1">{activeSeats}</p>
              </div>
              <div className="rounded-lg border border-border p-3.5">
                <p className="text-xs text-muted-foreground">Seat Ditagih (min. 5)</p>
                <p className="text-2xl font-semibold tabular-nums mt-1">{billedSeats}</p>
              </div>
              <div className="rounded-lg border border-border p-3.5">
                <p className="text-xs text-muted-foreground">Estimasi Total</p>
                <p className="text-2xl font-semibold tabular-nums mt-1">{formatIdr(total)}</p>
              </div>
            </div>
            <div className="rounded-lg bg-muted/50 border border-border p-3.5 text-xs text-muted-foreground space-y-1">
              <p className="font-medium text-foreground">Skema Midtrans Snap (P1)</p>
              <p>1. Generate invoice bulanan dengan jumlah pegawai, tarif Rp15.000, dan total.</p>
              <p>2. Pembayaran melalui Snap dengan order_id unik.</p>
              <p>3. Backend memverifikasi signature_key, nominal, dan status settlement / capture (accept).</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const meta = config[section];
  const Icon = meta.icon;

  return (
    <div className="p-4 lg:p-6 max-w-3xl">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Icon className="size-4" />
              {meta.title}
            </CardTitle>
            <Badge variant="outline">{meta.badge}</Badge>
          </div>
          <CardDescription>{meta.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {section === 'settings' && (
            <div className="grid sm:grid-cols-2 gap-3 pb-2">
              <div className="rounded-lg border border-border p-3 text-xs">
                <p className="text-muted-foreground">Nama Perusahaan</p>
                <p className="font-medium mt-0.5">{overview.company.name}</p>
              </div>
              <div className="rounded-lg border border-border p-3 text-xs">
                <p className="text-muted-foreground">Slug Tenant</p>
                <p className="font-mono font-medium mt-0.5">{overview.company.slug}</p>
              </div>
            </div>
          )}
          <div className="space-y-2">
            {meta.items.map((line) => (
              <div
                key={line}
                className="flex items-start gap-2.5 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs"
              >
                <CheckCircle2 className="size-3.5 mt-0.5 shrink-0 text-muted-foreground" />
                <span>{line}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

