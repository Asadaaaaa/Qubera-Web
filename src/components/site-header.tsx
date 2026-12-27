import { Bell, Moon, RefreshCw, Sun, WifiOff } from 'lucide-react';
import { navSectionGroupKey, type NavSection } from '@/components/app-sidebar';
import { useTheme } from '@/components/ThemeProvider';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useI18n, type TranslationKey } from '@/lib/i18n';

const sectionTitleKeys: Record<NavSection, TranslationKey> = {
  'check-in': 'title.checkIn',
  overview: 'title.overview',
  branches: 'title.branches',
  employees: 'title.employees',
  roles: 'title.roles',
  attendance: 'title.attendance',
  'attendance-records': 'title.attendanceRecords',
  'attendance-approvals': 'title.attendanceApprovals',
  'attendance-locations': 'title.attendanceLocations',
  'attendance-shifts': 'title.attendanceShifts',
  payroll: 'title.payroll',
  billing: 'title.billing',
  inbox: 'title.inbox',
  announcements: 'title.announcements',
  settings: 'title.settings',
  account: 'title.account'
};

interface SiteHeaderProps {
  activeSection: NavSection;
  companyName?: string;
  isOnline: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSelectSection: (section: NavSection) => void;
}

export function SiteHeader({
  activeSection,
  companyName,
  isOnline,
  isRefreshing,
  onRefresh,
  onSelectSection
}: SiteHeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const groupKey = navSectionGroupKey[activeSection];

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 px-4">
      <div className="flex w-full items-center gap-2">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden md:block">
              <BreadcrumbLink asChild>
                <span className="text-muted-foreground">
                  {companyName ?? t('common.appName')}
                </span>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block" />
            {groupKey && (
              <>
                <BreadcrumbItem className="hidden sm:block">
                  <BreadcrumbLink asChild>
                    <span className="text-muted-foreground">{t(groupKey)}</span>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden sm:block" />
              </>
            )}
            <BreadcrumbItem>
              <BreadcrumbPage>{t(sectionTitleKeys[activeSection])}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="ml-auto flex items-center gap-2">
          {!isOnline && (
            <Badge variant="outline" className="gap-1.5 text-xs text-muted-foreground">
              <WifiOff className="size-3" />
              {t('common.offlineReadOnly')}
            </Badge>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t('notif.ariaLabel')}
                className="size-8"
              >
                <Bell className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel className="flex items-center justify-between text-xs">
                <span>{t('notif.title')}</span>
                <Badge variant="outline" className="text-[10px] font-mono">
                  v1.0.1
                </Badge>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="px-3 py-5 text-center space-y-1">
                <p className="text-xs font-medium">{t('notif.emptyTitle')}</p>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {t('notif.emptyDesc')}
                </p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onSelectSection('inbox')}
                className="cursor-pointer justify-center text-xs font-medium"
              >
                {t('notif.openInbox')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onRefresh}
            disabled={!isOnline || isRefreshing}
            aria-label={t('common.refresh')}
            className="size-8"
          >
            <RefreshCw className={`size-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            aria-label={t('common.toggleTheme')}
            className="size-8"
          >
            {theme === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
          </Button>
        </div>
      </div>
    </header>
  );
}
