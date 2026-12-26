import {
  Camera,
  CheckCircle2,
  Clock,
  GitBranch,
  LayoutDashboard,
  MapPin,
  QrCode,
  ShieldCheck,
  Users,
  Wifi
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface DashboardMockupProps {
  compact?: boolean;
  className?: string;
}

export function DashboardMockup({ compact = false, className = '' }: DashboardMockupProps) {
  const { locale } = useI18n();
  const isId = locale === 'id';

  const branches = [
    { name: 'HQ Jakarta', present: '18 / 18', status: isId ? 'Terverifikasi' : 'Verified', pct: 100 },
    { name: isId ? 'Cabang Bandung' : 'Bandung Branch', present: '12 / 13', status: isId ? '1 Menunggu' : '1 Pending', pct: 92 },
    { name: isId ? 'Cabang Surabaya' : 'Surabaya Branch', present: '14 / 14', status: isId ? 'Terverifikasi' : 'Verified', pct: 100 }
  ];

  const feed = [
    {
      name: 'Nadia Kusuma',
      meta: isId ? '08:02 · HQ Jakarta · GPS 18m' : '08:02 · HQ Jakarta · GPS 18m',
      tag: 'QR + WiFi',
      ok: true
    },
    {
      name: 'Rafi Pratama',
      meta: isId ? '08:05 · Bandung · Di luar radius' : '08:05 · Bandung · Out of radius',
      tag: isId ? 'Approval' : 'Approval',
      ok: false
    },
    {
      name: 'Siti Rahma',
      meta: isId ? '08:09 · Surabaya · GPS 32m' : '08:09 · Surabaya · GPS 32m',
      tag: 'Photo + GPS',
      ok: true
    }
  ];

  return (
    <div
      className={`relative rounded-2xl border border-black/10 dark:border-white/12 bg-white/90 dark:bg-[#0e0e13]/92 backdrop-blur-xl shadow-[0_32px_100px_-24px_rgba(79,70,229,0.35)] overflow-hidden ${className}`}
    >
      {/* Window chrome */}
      <div className="flex items-center justify-between border-b border-black/8 dark:border-white/8 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-black/15 dark:bg-white/15" />
          <span className="size-2.5 rounded-full bg-black/15 dark:bg-white/15" />
          <span className="size-2.5 rounded-full bg-black/15 dark:bg-white/15" />
        </div>
        <div className="rounded-md border border-black/8 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04] px-3 py-0.5 text-[10px] font-mono text-neutral-500 dark:text-neutral-400">
          app.qubera.id/dashboard
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-600 dark:text-indigo-300">
          <span className="size-1.5 rounded-full bg-indigo-500" />
          Live Preview
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[175px_1fr]">
        {/* Mini sidebar rail */}
        {!compact && (
          <div className="hidden md:flex flex-col gap-3 border-r border-black/8 dark:border-white/8 bg-black/[0.02] dark:bg-white/[0.02] p-3 text-left">
            <div className="flex items-center gap-2 px-1.5 py-1">
              <div className="flex size-6 items-center justify-center rounded-md bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 text-xs font-bold">
                Q
              </div>
              <div className="leading-tight">
                <p className="text-[11px] font-semibold">Qubera</p>
                <p className="text-[9px] text-neutral-500">Smart Attendance</p>
              </div>
            </div>

            <div className="space-y-0.5 text-[11px]">
              {[
                { icon: LayoutDashboard, label: 'Overview', active: true },
                { icon: Clock, label: isId ? 'Absensi' : 'Attendance', active: false },
                { icon: GitBranch, label: isId ? 'Cabang' : 'Branches', active: false },
                { icon: Users, label: isId ? 'Pegawai' : 'Employees', active: false },
                { icon: ShieldCheck, label: 'RBAC', active: false }
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className={`flex items-center gap-2 rounded-md px-2 py-1.5 ${
                      item.active
                        ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 font-medium'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    <Icon className="size-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-auto rounded-lg border border-black/8 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] p-2.5 text-[10px] space-y-1.5">
              <p className="text-neutral-500">{isId ? 'Verifikasi Aktif' : 'Active Checks'}</p>
              <div className="flex flex-wrap gap-1">
                <span className="inline-flex items-center gap-0.5 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[9px] text-indigo-600 dark:text-indigo-300">
                  <MapPin className="size-2.5" /> GPS
                </span>
                <span className="inline-flex items-center gap-0.5 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[9px] text-indigo-600 dark:text-indigo-300">
                  <QrCode className="size-2.5" /> QR
                </span>
                <span className="inline-flex items-center gap-0.5 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[9px] text-indigo-600 dark:text-indigo-300">
                  <Wifi className="size-2.5" /> IP
                </span>
                <span className="inline-flex items-center gap-0.5 rounded bg-black/8 dark:bg-white/10 px-1.5 py-0.5 text-[9px] text-neutral-600 dark:text-neutral-300">
                  <Camera className="size-2.5" /> Selfie
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Main dashboard content preview */}
        <div className="p-4 sm:p-5 space-y-4 text-left">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-neutral-500">
                {isId ? 'Ringkasan Kehadiran Hari Ini' : 'Today’s Attendance Pulse'}
              </p>
              <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
                <span className="text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums">
                  96.4%
                </span>
                <span className="whitespace-nowrap rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                  44 / 45 {isId ? 'Hadir' : 'Present'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="whitespace-nowrap inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-[10px] font-medium text-indigo-600 dark:text-indigo-300">
                <MapPin className="size-3" /> 50m Radius
              </span>
              <span className="whitespace-nowrap inline-flex items-center gap-1 rounded-full border border-black/10 dark:border-white/10 px-2.5 py-1 text-[10px] text-neutral-600 dark:text-neutral-300">
                <QrCode className="size-3" /> {isId ? 'QR Dinamis' : 'Dynamic QR'}
              </span>
            </div>
          </div>

          {/* 3 branch progress cards */}
          {compact ? (
            <div className="space-y-2">
              {branches.map((b) => (
                <div
                  key={b.name}
                  className="rounded-xl border border-black/8 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] px-3.5 py-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-3 text-[11px]">
                    <span className="font-medium whitespace-nowrap">{b.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-neutral-500 whitespace-nowrap">{b.status}</span>
                      <span className="font-mono text-[10px] font-medium whitespace-nowrap">{b.present}</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-400"
                      style={{ width: `${b.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-3">
              {branches.map((b) => (
                <div
                  key={b.name}
                  className="rounded-xl border border-black/8 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium truncate">{b.name}</span>
                    <span className="font-mono text-[10px] text-neutral-500 whitespace-nowrap">
                      {b.present}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-400"
                      style={{ width: `${b.pct}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-neutral-500 whitespace-nowrap">{b.status}</p>
                </div>
              ))}
            </div>
          )}

          {/* Check-in feed */}
          {!compact && (
            <div className="rounded-xl border border-black/8 dark:border-white/10 bg-black/[0.015] dark:bg-white/[0.02] overflow-hidden">
              <div className="flex items-center justify-between border-b border-black/8 dark:border-white/8 px-3 py-2 text-[10px] text-neutral-500">
                <span>{isId ? 'Log Check-In Terbaru' : 'Recent Check-In Feed'}</span>
                <span className="font-mono">08:00 – 08:15 WIB</span>
              </div>
              <div className="divide-y divide-black/6 dark:divide-white/6">
                {feed.map((row) => (
                  <div key={row.name} className="flex items-center justify-between gap-2 px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium truncate">{row.name}</p>
                      <p className="text-[10px] text-neutral-500 truncate">{row.meta}</p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        row.ok
                          ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {row.ok ? <CheckCircle2 className="size-2.5" /> : <Clock className="size-2.5" />}
                      {row.tag}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
