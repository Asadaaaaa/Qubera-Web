import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  ChevronsUpDown,
  Languages,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  WifiOff
} from 'lucide-react';
import { toast } from 'sonner';
import { QuberaLogo } from '@/components/qubera-logo';
import { useTheme } from '@/components/ThemeProvider';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AccountView } from '@/components/views/account-view';
import { PersonalAttendanceView } from '@/components/views/personal-attendance-view';
import { PersonalOverviewView } from '@/components/views/personal-overview-view';
import {
  apiFetchAttendanceOverview,
  type AttendanceOverviewData,
  type SessionData,
  type TenantOverviewData
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface EmployeeWorkspaceProps {
  session: SessionData;
  overview: TenantOverviewData;
  isOnline: boolean;
  activeSection?: 'personal-overview' | 'personal-attendance' | 'account';
  onSelectSection?: (section: 'personal-overview' | 'personal-attendance' | 'account') => void;
  accountTab?: 'account' | 'subscription' | 'preferences' | 'security';
  onAccountTabChange?: (tab: 'account' | 'subscription' | 'preferences' | 'security') => void;
  onSwitchCompany: (companyId: string) => void;
  onLogout: () => void;
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function EmployeeWorkspace({
  session,
  overview,
  isOnline,
  activeSection,
  onSelectSection,
  accountTab,
  onAccountTabChange,
  onSwitchCompany,
  onLogout
}: EmployeeWorkspaceProps) {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale, t } = useI18n();
  const [internalTab, setInternalTab] = useState('overview');
  const activeTab = activeSection
    ? activeSection === 'personal-attendance'
      ? 'check-in'
      : activeSection === 'account'
        ? 'account'
        : 'overview'
    : internalTab;

  const setActiveTab = (next: string) => {
    setInternalTab(next);
    if (onSelectSection) {
      onSelectSection(
        next === 'check-in'
          ? 'personal-attendance'
          : next === 'account'
            ? 'account'
            : 'personal-overview'
      );
    }
  };
  const [attendance, setAttendance] = useState<AttendanceOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const next = await apiFetchAttendanceOverview(session.token, overview.company.id);
      setAttendance(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('common.loadWorkspaceError'));
    } finally {
      setLoading(false);
    }
  }, [session.token, overview.company.id, t]);

  useEffect(() => {
    void loadAttendance();
  }, [loadAttendance]);

  const pendingCount = (attendance?.approvals ?? []).filter((a) => a.status === 'pending').length;

  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col">
      {/* Minimalist Employee Top Bar (No Admin Sidebar) */}
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-primary flex size-7 shrink-0 items-center justify-center rounded-md p-1">
              <QuberaLogo inverted className="size-full" />
            </div>
            {session.companies.length > 1 ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 gap-1.5 px-2 text-sm font-medium">
                    <span className="truncate max-w-[140px] sm:max-w-[200px]">{overview.company.name}</span>
                    <ChevronsUpDown className="size-3.5 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                    {t('nav.companiesHeader')}
                  </DropdownMenuLabel>
                  {session.companies.map((c) => (
                    <DropdownMenuItem
                      key={c.companyId}
                      onClick={() => onSwitchCompany(c.companyId)}
                      className="cursor-pointer gap-2"
                    >
                      <Building2 className="size-3.5" />
                      <span className="truncate">{c.companyName}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <span className="truncate text-sm font-medium">{overview.company.name}</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {!isOnline && (
              <Badge variant="outline" className="gap-1 text-[11px] text-muted-foreground">
                <WifiOff className="size-3" />
                <span className="hidden sm:inline">{t('common.offlineReadOnly')}</span>
              </Badge>
            )}
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8"
              disabled={!isOnline || loading}
              onClick={() => void loadAttendance()}
              aria-label={t('common.refresh')}
            >
              <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-8"
              onClick={toggleTheme}
              aria-label={t('common.toggleTheme')}
            >
              {theme === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="ghost" size="icon" className="size-8 rounded-full">
                  <Avatar className="size-7">
                    <AvatarFallback className="bg-secondary text-[11px] font-medium">
                      {initialsOf(session.user.name)}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="font-normal">
                  <div className="text-sm font-medium truncate">{session.user.name}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    @{session.user.username}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => setLocale(locale === 'en' ? 'id' : 'en')}
                  className="cursor-pointer justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Languages className="size-4" />
                    {t('common.language')}
                  </span>
                  <span className="font-mono text-xs uppercase text-muted-foreground">{locale}</span>
                </DropdownMenuItem>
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
          </div>
        </div>
      </header>

      {/* Focused Centered Mobile-First Body */}
      <main className="mx-auto w-full max-w-3xl flex-1 p-4 sm:p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-fit">
            <TabsTrigger value="overview">{t('nav.overview')}</TabsTrigger>
            <TabsTrigger value="check-in">
              {t('nav.attendance')}
              {pendingCount > 0 ? ` (${pendingCount})` : ''}
            </TabsTrigger>
            <TabsTrigger value="account">{t('account.navAccount')}</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <PersonalOverviewView
              session={session}
              companyId={overview.company.id}
              companyName={overview.company.name}
              onGoToAttendance={() => setActiveTab('check-in')}
              externalData={attendance}
              embedded
            />
          </TabsContent>

          <TabsContent value="check-in">
            <div className="-m-4 lg:-m-6">
              <PersonalAttendanceView
                session={session}
                companyId={overview.company.id}
                companyName={overview.company.name}
                isOnline={isOnline}
              />
            </div>
          </TabsContent>

          <TabsContent value="account">
            <div className="-m-4 lg:-m-6">
              <AccountView
                session={session}
                overview={overview}
                activeTab={accountTab}
                onTabChange={onAccountTabChange}
              />
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
