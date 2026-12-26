import { Moon, RefreshCw, Sun, WifiOff } from 'lucide-react';
import { LanguageSwitcher } from '@/components/language-switcher';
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
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { navSectionGroupKey, type NavSection } from '@/components/app-sidebar';
import { useI18n, type TranslationKey } from '@/lib/i18n';

const sectionTitleKeys: Record<NavSection, TranslationKey> = {
  overview: 'title.overview',
  branches: 'title.branches',
  employees: 'title.employees',
  roles: 'title.roles',
  attendance: 'title.attendance',
  payroll: 'title.payroll',
  billing: 'title.billing',
  inbox: 'title.inbox',
  announcements: 'title.announcements',
  settings: 'title.settings'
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
  const { t } = useI18n();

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
            <BreadcrumbItem className="hidden sm:block">
              <BreadcrumbLink asChild>
                <span className="text-muted-foreground">
                  {t(navSectionGroupKey[activeSection])}
                </span>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden sm:block" />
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
          <LanguageSwitcher />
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
