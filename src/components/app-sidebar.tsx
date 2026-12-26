import {
  Bell,
  Building2,
  CalendarClock,
  ChevronRight,
  ChevronsUpDown,
  CreditCard,
  GitBranch,
  KeyRound,
  Languages,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  Wallet
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar
} from '@/components/ui/sidebar';
import type { SessionData } from '@/lib/api';
import { useI18n, type TranslationKey } from '@/lib/i18n';

export type NavSection =
  | 'overview'
  | 'branches'
  | 'employees'
  | 'roles'
  | 'attendance'
  | 'payroll'
  | 'billing'
  | 'inbox'
  | 'announcements'
  | 'settings';

export const navSectionGroupKey: Record<NavSection, TranslationKey> = {
  overview: 'nav.groupOrganization',
  branches: 'nav.groupOrganization',
  employees: 'nav.groupOrganization',
  roles: 'nav.groupOrganization',
  attendance: 'nav.groupOperations',
  payroll: 'nav.groupOperations',
  billing: 'nav.groupOperations',
  inbox: 'nav.groupWorkspace',
  announcements: 'nav.groupWorkspace',
  settings: 'nav.groupWorkspace'
};

interface AppSidebarProps {
  session: SessionData;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onSwitchCompany: (companyId: string) => void;
  onLogout: () => void;
}

interface NavGroupConfig {
  key: string;
  labelKey: TranslationKey;
  icon: typeof LayoutDashboard;
  defaultOpen?: boolean;
  items: Array<{
    id: NavSection;
    labelKey: TranslationKey;
    icon: typeof LayoutDashboard;
    badge?: string;
  }>;
}

const navGroups: NavGroupConfig[] = [
  {
    key: 'organization',
    labelKey: 'nav.groupOrganization',
    icon: Building2,
    defaultOpen: true,
    items: [
      { id: 'overview', labelKey: 'nav.overview', icon: LayoutDashboard },
      { id: 'branches', labelKey: 'nav.branches', icon: GitBranch },
      { id: 'employees', labelKey: 'nav.employees', icon: Users },
      { id: 'roles', labelKey: 'nav.roles', icon: KeyRound }
    ]
  },
  {
    key: 'operations',
    labelKey: 'nav.groupOperations',
    icon: CalendarClock,
    defaultOpen: true,
    items: [
      { id: 'attendance', labelKey: 'nav.attendance', icon: CalendarClock, badge: 'P1' },
      { id: 'payroll', labelKey: 'nav.payroll', icon: Wallet, badge: 'P2' },
      { id: 'billing', labelKey: 'nav.billing', icon: CreditCard }
    ]
  },
  {
    key: 'workspace',
    labelKey: 'nav.groupWorkspace',
    icon: Settings,
    defaultOpen: false,
    items: [
      { id: 'inbox', labelKey: 'nav.inbox', icon: Bell, badge: 'P1' },
      { id: 'announcements', labelKey: 'nav.announcements', icon: Megaphone, badge: 'P1' },
      { id: 'settings', labelKey: 'nav.settings', icon: Settings }
    ]
  }
];

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function AppSidebar({
  session,
  activeSection,
  onSelectSection,
  onSwitchCompany,
  onLogout
}: AppSidebarProps) {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale, t } = useI18n();
  const { isMobile } = useSidebar();

  const activeCompany = session.companies.find(
    (c) => c.companyId === session.activeCompanyId
  );

  return (
    <Sidebar collapsible="icon">
      {/* sidebar-07 TeamSwitcher */}
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg font-bold text-sm">
                    Q
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">
                      {activeCompany?.companyName ?? t('common.appName')}
                    </span>
                    <span className="truncate text-xs text-muted-foreground capitalize">
                      {activeCompany?.subscriptionStatus ?? 'workspace'} ·{' '}
                      {activeCompany?.roles[0] ?? 'member'}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-(--radix-dropdown-menu-trigger-width) min-w-60 rounded-lg"
                align="start"
                side={isMobile ? 'bottom' : 'right'}
                sideOffset={4}
              >
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  {t('nav.companiesHeader')}
                </DropdownMenuLabel>
                {session.companies.map((c, idx) => (
                  <DropdownMenuItem
                    key={c.companyId}
                    onClick={() => onSwitchCompany(c.companyId)}
                    className="gap-2 p-2 cursor-pointer"
                  >
                    <div className="flex size-6 items-center justify-center rounded-md border">
                      <Building2 className="size-3.5 shrink-0" />
                    </div>
                    <div className="grid flex-1 leading-tight">
                      <span className="truncate text-sm font-medium">{c.companyName}</span>
                      <span className="truncate text-[11px] text-muted-foreground">
                        {c.employeeCode} · {c.roles.join(', ')}
                      </span>
                    </div>
                    <DropdownMenuShortcut>⌘{idx + 1}</DropdownMenuShortcut>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      {/* sidebar-07 Collapsible NavMain */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t('common.webErp')}</SidebarGroupLabel>
          <SidebarMenu>
            {navGroups.map((group) => {
              const GroupIcon = group.icon;
              const isGroupActive = group.items.some((item) => item.id === activeSection);
              return (
                <Collapsible
                  key={group.key}
                  asChild
                  defaultOpen={group.defaultOpen || isGroupActive}
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton tooltip={t(group.labelKey)} isActive={isGroupActive}>
                        <GroupIcon />
                        <span>{t(group.labelKey)}</span>
                        <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {group.items.map((item) => (
                          <SidebarMenuSubItem key={item.id}>
                            <SidebarMenuSubButton
                              asChild
                              isActive={activeSection === item.id}
                            >
                              <button
                                type="button"
                                onClick={() => onSelectSection(item.id)}
                                className="w-full cursor-pointer justify-between"
                              >
                                <span className="truncate">{t(item.labelKey)}</span>
                                {item.badge && (
                                  <span className="ml-auto text-[10px] font-mono text-muted-foreground">
                                    {item.badge}
                                  </span>
                                )}
                              </button>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      {/* sidebar-07 NavUser */}
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarFallback className="rounded-lg bg-secondary text-xs font-medium">
                      {initialsOf(session.user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{session.user.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {session.user.email}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
                side={isMobile ? 'bottom' : 'right'}
                align="end"
                sideOffset={4}
              >
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <Avatar className="h-8 w-8 rounded-lg">
                      <AvatarFallback className="rounded-lg bg-secondary text-xs font-medium">
                        {initialsOf(session.user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-medium">{session.user.name}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {session.user.email}
                      </span>
                      {session.user.isPlatformAdmin && (
                        <Badge variant="default" className="w-fit mt-1 gap-1 text-[10px]">
                          <ShieldCheck className="size-3" />
                          {t('nav.platformAdmin')}
                        </Badge>
                      )}
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={() => setLocale(locale === 'en' ? 'id' : 'en')}
                    className="cursor-pointer justify-between"
                  >
                    <span className="flex items-center gap-2">
                      <Languages className="size-4" />
                      {t('common.language')}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground uppercase">
                      {locale}
                    </span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={toggleTheme} className="cursor-pointer">
                    {theme === 'dark' ? (
                      <Sun className="size-4" />
                    ) : (
                      <Moon className="size-4" />
                    )}
                    <span>{theme === 'dark' ? t('common.lightMode') : t('common.darkMode')}</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={onLogout}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="size-4" />
                  <span>{t('nav.logoutClearCache')}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
