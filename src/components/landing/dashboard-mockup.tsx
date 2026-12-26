import {
  Bell,
  Building2,
  ChevronDown,
  ChevronsUpDown,
  KeyRound,
  Mail,
  PanelLeft,
  RefreshCw,
  Search,
  Sun,
  Users,
  Wallet
} from 'lucide-react';
import { QuberaLogo } from '@/components/qubera-logo';
import { useI18n } from '@/lib/i18n';

interface DashboardMockupProps {
  compact?: boolean;
  className?: string;
}

/**
 * High-fidelity mirror of Qubera's actual /dashboard (shadcn sidebar-07 + SiteHeader +
 * 4 KPI SectionCards + AttendanceChart + Organization Summary table with skeleton rows).
 * Uses pure tweakcn Vercel design tokens so Light & Dark match /dashboard 1:1.
 */
export function DashboardMockup({ compact = false, className = '' }: DashboardMockupProps) {
  const { locale } = useI18n();
  const isId = locale === 'id';

  const kpis = [
    {
      label: isId ? 'Cabang Aktif' : 'Active Branches',
      value: '3',
      badge: isId ? 'Live' : 'Live',
      badgeIcon: Building2,
      foot1: isId ? '1 Kantor Pusat (HQ)' : '1 Headquarters (HQ)',
      foot2: isId ? 'Titik radius GPS siap (P1)' : 'GPS radius points ready (P1)'
    },
    {
      label: isId ? 'Pegawai Terdaftar' : 'Registered Employees',
      value: '45',
      badge: isId ? '2 menunggu' : '2 pending',
      badgeIcon: Mail,
      foot1: isId ? '45 seat terhitung billing' : '45 billable seats',
      foot2: isId ? 'Owner & manager termasuk' : 'Owners & managers included'
    },
    {
      label: isId ? 'Role & Matriks RBAC' : 'Roles & RBAC Matrix',
      value: '4',
      badge: isId ? '12 izin' : '12 permissions',
      badgeIcon: KeyRound,
      foot1: isId ? '0 role kustom' : '0 custom roles',
      foot2: isId ? 'Override grant/deny aktif' : 'Per-user overrides supported'
    },
    {
      label: isId ? 'Estimasi Tagihan' : 'Est. Monthly Bill',
      value: 'Rp 675.000',
      badge: 'TRIAL',
      badgeIcon: Wallet,
      foot1: isId ? '45 seat × Rp15.000' : '45 seats × Rp15,000',
      foot2: isId ? 'Min. 5 seat · Midtrans' : 'Min. 5 seats · Midtrans'
    }
  ];

  return (
    <div
      className={`relative rounded-xl border border-border bg-background text-foreground shadow-[0_24px_80px_-20px_rgba(0,0,0,0.3)] dark:shadow-[0_24px_90px_-18px_rgba(255,255,255,0.06)] overflow-hidden text-left ${className}`}
    >
      <div className={`grid ${compact ? 'grid-cols-1 md:grid-cols-[155px_1fr]' : 'grid-cols-1 md:grid-cols-[205px_1fr]'}`}>
        {/* Mirrors actual sidebar-07 AppSidebar */}
        <aside className="hidden md:flex flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
          {/* TeamSwitcher header */}
          <div className="flex items-center gap-2.5 px-3 py-3 border-b border-sidebar-border/60">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-sidebar-primary p-1">
              <QuberaLogo inverted className="size-full" />
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[11px] font-semibold">PT Qubera Nusantara</p>
              <p className="truncate text-[9px] text-muted-foreground">Trial · Owner</p>
            </div>
            <ChevronsUpDown className="size-3 shrink-0 text-muted-foreground" />
          </div>

          {/* NavMain collapsible groups */}
          <div className="flex-1 p-2.5 space-y-3 text-[11px]">
            <p className="px-2 text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
              Web ERP
            </p>

            {/* Organization */}
            <div className="space-y-1">
              <div className="flex items-center gap-2 rounded-md px-2 py-1 font-medium text-foreground">
                <Building2 className="size-3.5 shrink-0" />
                <span className="truncate">{isId ? 'Organisasi' : 'Organization'}</span>
                <ChevronDown className="ml-auto size-3 text-muted-foreground" />
              </div>
              <div className="ml-3.5 border-l border-sidebar-border pl-2.5 space-y-0.5 text-[10.5px]">
                <div className="rounded-md bg-sidebar-accent text-sidebar-accent-foreground font-medium px-2 py-1">
                  Overview
                </div>
                <div className="px-2 py-1 text-muted-foreground">{isId ? 'Cabang' : 'Branches'}</div>
                {!compact && (
                  <>
                    <div className="px-2 py-1 text-muted-foreground">
                      {isId ? 'Pegawai' : 'Employees'}
                    </div>
                    <div className="px-2 py-1 text-muted-foreground">
                      {isId ? 'Role & RBAC' : 'Roles & RBAC'}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Human Resource */}
            <div className="space-y-1">
              <div className="flex items-center gap-2 rounded-md px-2 py-1 font-medium text-foreground">
                <Users className="size-3.5 shrink-0" />
                <span className="truncate">Human Resource</span>
                <ChevronDown className="ml-auto size-3 text-muted-foreground" />
              </div>
              <div className="ml-3.5 border-l border-sidebar-border pl-2.5 space-y-0.5 text-[10.5px]">
                <div className="flex items-center justify-between px-2 py-1 text-muted-foreground">
                  <span>{isId ? 'Kehadiran' : 'Attendance'}</span>
                  <span className="font-mono text-[9px]">P1</span>
                </div>
                {!compact && (
                  <div className="flex items-center justify-between px-2 py-1 text-muted-foreground">
                    <span>{isId ? 'Penggajian' : 'Payroll'}</span>
                    <span className="font-mono text-[9px]">P2</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* NavUser footer */}
          <div className="flex items-center gap-2 border-t border-sidebar-border/60 px-3 py-2.5">
            <div className="flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-[9px] font-medium">
              MA
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[10.5px] font-medium">Mikail Asada</p>
              <p className="truncate text-[9px] text-muted-foreground">mika@qubera.id</p>
            </div>
            <ChevronsUpDown className="size-3 shrink-0 text-muted-foreground" />
          </div>
        </aside>

        {/* Mirrors actual SidebarInset (SiteHeader + View Content) */}
        <div className="flex flex-col min-w-0">
          {/* SiteHeader */}
          <div className="flex h-11 shrink-0 items-center gap-2 border-b border-border px-3.5">
            <PanelLeft className="size-3.5 text-muted-foreground shrink-0" />
            <span className="h-3.5 w-px bg-border shrink-0" />
            <div className="flex items-center gap-1.5 text-[11px] min-w-0 truncate">
              <span className="hidden sm:inline text-muted-foreground truncate">
                PT Qubera Nusantara
              </span>
              <span className="hidden sm:inline text-muted-foreground">›</span>
              <span className="hidden lg:inline text-muted-foreground">
                {isId ? 'Organisasi' : 'Organization'}
              </span>
              <span className="hidden lg:inline text-muted-foreground">›</span>
              <span className="font-medium truncate">Overview</span>
            </div>

            <div className="ml-auto flex items-center gap-1.5 shrink-0">
              {[Bell, RefreshCw, Sun].map((Icon, idx) => (
                <span
                  key={idx}
                  className="flex size-6 items-center justify-center rounded-md border border-border text-muted-foreground"
                >
                  <Icon className="size-3" />
                </span>
              ))}
            </div>
          </div>

          {/* Dashboard Body */}
          <div className="p-3.5 space-y-3 bg-background">
            {/* 4 KPI SectionCards (2x2 in compact, 4-col in full) */}
            <div className={`grid gap-2.5 ${compact ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'}`}>
              {kpis.map((card) => {
                const BadgeIcon = card.badgeIcon;
                return (
                  <div
                    key={card.label}
                    className="rounded-lg border border-border bg-card p-2.5 flex flex-col justify-between gap-2 min-w-0"
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="text-[9.5px] text-muted-foreground leading-tight">
                        {card.label}
                      </span>
                      {!compact && (
                        <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-0.5 rounded-full border border-border px-1.5 py-0.5 text-[8.5px] text-muted-foreground">
                          <BadgeIcon className="size-2.5" />
                          {card.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-base sm:text-lg font-semibold tracking-tight tabular-nums leading-none whitespace-nowrap">
                      {card.value}
                    </p>
                    {!compact && (
                      <div className="space-y-0.5 text-[9px] text-muted-foreground leading-tight">
                        <p className="font-medium text-foreground truncate">{card.foot1}</p>
                        <p className="truncate">{card.foot2}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Mirrors AttendanceChart card (monochrome Recharts look) */}
            <div className="rounded-lg border border-border bg-card p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] font-semibold truncate">
                    {isId ? 'Tren Kehadiran' : 'Attendance Trend'}
                  </span>
                  <span className="hidden sm:inline whitespace-nowrap rounded-full border border-border px-1.5 py-0.5 text-[8.5px] text-muted-foreground">
                    P1 Preview
                  </span>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-[9px] text-muted-foreground">
                  {isId ? '14 hari terakhir' : 'Last 14 days'}
                  <ChevronDown className="size-2.5" />
                </span>
              </div>

              <svg
                viewBox="0 0 640 120"
                className="w-full h-24 sm:h-28 text-foreground"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="mockup-area-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
                  </linearGradient>
                </defs>
                {[28, 56, 84].map((y) => (
                  <line
                    key={y}
                    x1="0"
                    y1={y}
                    x2="640"
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.08"
                    strokeDasharray="3 4"
                  />
                ))}
                <path
                  d="M0 78 C 52 72, 88 46, 148 52 C 206 58, 250 32, 316 36 C 384 40, 422 22, 492 30 C 556 38, 594 20, 640 24 L 640 120 L 0 120 Z"
                  fill="url(#mockup-area-fill)"
                />
                <path
                  d="M0 78 C 52 72, 88 46, 148 52 C 206 58, 250 32, 316 36 C 384 40, 422 22, 492 30 C 556 38, 594 20, 640 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeOpacity="0.85"
                />
                <path
                  d="M0 102 C 66 96, 128 106, 198 94 C 268 82, 338 98, 412 88 C 488 78, 564 96, 640 86"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeOpacity="0.32"
                />
              </svg>
            </div>

            {/* Mirrors Organization Summary table with 1 real-shape row + sleek skeleton loaders */}
            {!compact && (
              <div className="rounded-lg border border-border bg-card p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 rounded-md bg-muted p-0.5 text-[9.5px] font-medium">
                    <span className="rounded bg-background px-2 py-0.5 shadow-2xs">
                      {isId ? 'Pegawai (45)' : 'Employees (45)'}
                    </span>
                    <span className="px-2 py-0.5 text-muted-foreground">
                      {isId ? 'Cabang (3)' : 'Branches (3)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-[9.5px] text-muted-foreground w-44">
                    <Search className="size-2.5 shrink-0" />
                    <span className="truncate">
                      {isId ? 'Cari pegawai atau cabang...' : 'Search employees...'}
                    </span>
                  </div>
                </div>

                <div className="rounded-md border border-border overflow-hidden text-[10px]">
                  <div className="grid grid-cols-[64px_1fr_1fr_58px_60px] gap-2 border-b border-border bg-muted/40 px-3 py-1.5 text-muted-foreground font-medium">
                    <span>{isId ? 'Kode' : 'Code'}</span>
                    <span>{isId ? 'Nama' : 'Name'}</span>
                    <span className="hidden sm:block">{isId ? 'Cabang' : 'Branch'}</span>
                    <span>Role</span>
                    <span className="text-right">Status</span>
                  </div>
                  <div className="grid grid-cols-[64px_1fr_1fr_58px_60px] gap-2 items-center border-b border-border px-3 py-2">
                    <span className="font-mono text-[9.5px]">EMP-0001</span>
                    <span className="font-medium truncate">Mikail Asada</span>
                    <span className="hidden sm:block text-muted-foreground truncate">HQ</span>
                    <span className="inline-flex w-fit rounded bg-secondary px-1.5 py-0.5 text-[9px]">
                      owner
                    </span>
                    <span className="ml-auto rounded-full border border-border px-1.5 py-0.5 text-[9px]">
                      Active
                    </span>
                  </div>
                  {/* Skeleton loading rows */}
                  {[0, 1].map((row) => (
                    <div
                      key={row}
                      className="grid grid-cols-[64px_1fr_1fr_58px_60px] gap-2 items-center border-b last:border-b-0 border-border px-3 py-2"
                    >
                      <span className="h-2.5 w-12 rounded bg-muted animate-pulse" />
                      <span className="h-2.5 w-28 rounded bg-muted animate-pulse" />
                      <span className="hidden sm:block h-2.5 w-16 rounded bg-muted animate-pulse" />
                      <span className="h-3.5 w-11 rounded bg-muted animate-pulse" />
                      <span className="ml-auto h-3.5 w-11 rounded-full bg-muted animate-pulse" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
