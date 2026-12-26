import {
  Bell,
  Building2,
  CalendarClock,
  ChevronsUpDown,
  CreditCard,
  GitBranch,
  KeyRound,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail
} from '@/components/ui/sidebar';
import type { SessionData } from '@/lib/api';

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

interface AppSidebarProps {
  session: SessionData;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onSwitchCompany: (companyId: string) => void;
  onLogout: () => void;
}

const primaryNav: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'branches', label: 'Cabang', icon: GitBranch },
  { id: 'employees', label: 'Pegawai', icon: Users },
  { id: 'roles', label: 'Role & RBAC', icon: KeyRound }
];

const modulesNav: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
}> = [
  { id: 'attendance', label: 'Kehadiran', icon: CalendarClock, badge: 'P1' },
  { id: 'payroll', label: 'Penggajian', icon: Wallet, badge: 'P2' },
  { id: 'billing', label: 'Billing & Invoice', icon: CreditCard }
];

const secondaryNav: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
}> = [
  { id: 'inbox', label: 'Inbox', icon: Bell, badge: 'P1' },
  { id: 'announcements', label: 'Pengumuman', icon: Megaphone, badge: 'P1' },
  { id: 'settings', label: 'Pengaturan', icon: Settings }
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
  const activeCompany = session.companies.find(
    (c) => c.companyId === session.activeCompanyId
  );

  return (
    <Sidebar collapsible="icon" variant="inset">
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
                    <span className="truncate font-semibold">
                      {activeCompany?.companyName ?? 'Qubera ERP'}
                    </span>
                    <span className="truncate text-xs text-muted-foreground capitalize">
                      {activeCompany?.subscriptionStatus ?? 'workspace'} ·{' '}
                      {activeCompany?.roles[0] ?? 'member'}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-64 rounded-lg"
                side="bottom"
                align="start"
                sideOffset={4}
              >
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Perusahaan (X-Company-Id)
                </DropdownMenuLabel>
                {session.companies.map((c) => (
                  <DropdownMenuItem
                    key={c.companyId}
                    onClick={() => onSwitchCompany(c.companyId)}
                    className="gap-2 p-2 cursor-pointer"
                  >
                    <div className="flex size-6 items-center justify-center rounded-md border border-border">
                      <Building2 className="size-3.5" />
                    </div>
                    <div className="grid flex-1 leading-tight">
                      <span className="truncate text-sm font-medium">{c.companyName}</span>
                      <span className="truncate text-[11px] text-muted-foreground">
                        {c.employeeCode} · {c.roles.join(', ')}
                      </span>
                    </div>
                    {c.companyId === session.activeCompanyId && (
                      <Badge variant="secondary" className="text-[10px]">
                        Aktif
                      </Badge>
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Organisasi</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {primaryNav.map((item) => {
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      tooltip={item.label}
                      isActive={activeSection === item.id}
                      onClick={() => onSelectSection(item.id)}
                    >
                      <Icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Operasional & Billing</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {modulesNav.map((item) => {
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      tooltip={item.label}
                      isActive={activeSection === item.id}
                      onClick={() => onSelectSection(item.id)}
                    >
                      <Icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {item.badge && (
                      <SidebarMenuBadge className="text-[10px] text-muted-foreground">
                        {item.badge}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-auto">
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {secondaryNav.map((item) => {
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      tooltip={item.label}
                      isActive={activeSection === item.id}
                      onClick={() => onSelectSection(item.id)}
                    >
                      <Icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {item.badge && (
                      <SidebarMenuBadge className="text-[10px] text-muted-foreground">
                        {item.badge}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                >
                  <Avatar className="size-8 rounded-lg">
                    <AvatarFallback className="rounded-lg bg-secondary text-xs font-medium">
                      {initialsOf(session.user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{session.user.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      @{session.user.username}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-56 rounded-lg"
                side="top"
                align="end"
                sideOffset={4}
              >
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{session.user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{session.user.email}</p>
                    {session.user.isPlatformAdmin && (
                      <Badge variant="default" className="w-fit mt-1 gap-1 text-[10px]">
                        <ShieldCheck className="size-3" />
                        Platform Admin
                      </Badge>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={toggleTheme} className="cursor-pointer">
                  {theme === 'dark' ? (
                    <Sun className="mr-2 size-4" />
                  ) : (
                    <Moon className="mr-2 size-4" />
                  )}
                  <span>{theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={onLogout}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 size-4" />
                  <span>Keluar & Hapus Cache</span>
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

