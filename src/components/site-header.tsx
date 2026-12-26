import { Moon, RefreshCw, Sun, WifiOff } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { NavSection } from '@/components/app-sidebar';

const sectionTitles: Record<NavSection, string> = {
  overview: 'Overview',
  branches: 'Manajemen Cabang',
  employees: 'Direktori Pegawai & Undangan',
  roles: 'Role & RBAC',
  attendance: 'Kehadiran',
  payroll: 'Penggajian',
  billing: 'Billing & Invoice',
  inbox: 'Inbox Notifikasi',
  announcements: 'Pengumuman',
  settings: 'Pengaturan Perusahaan'
};

interface SiteHeaderProps {
  activeSection: NavSection;
  companyName?: string;
  isOnline: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function SiteHeader({
  activeSection,
  companyName,
  isOnline,
  isRefreshing,
  onRefresh
}: SiteHeaderProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border transition-[width,height] ease-linear px-4 lg:px-6">
      <div className="flex w-full items-center gap-2">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-1 h-4" />
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-sm font-semibold truncate">{sectionTitles[activeSection]}</h1>
          {companyName && (
            <span className="hidden sm:inline text-xs text-muted-foreground truncate">
              / {companyName}
            </span>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {!isOnline && (
            <Badge variant="outline" className="gap-1.5 text-xs text-muted-foreground">
              <WifiOff className="size-3" />
              Offline (Hanya Baca)
            </Badge>
          )}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onRefresh}
            disabled={!isOnline || isRefreshing}
            aria-label="Muat ulang data"
            className="size-8"
          >
            <RefreshCw className={`size-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="size-8"
          >
            {theme === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
          </Button>
        </div>
      </div>
    </header>
  );
}

