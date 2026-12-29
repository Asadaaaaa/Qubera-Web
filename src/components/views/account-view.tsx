import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  CreditCard,
  FileText,
  Languages,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  User
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  createDataTableColumnHelper,
  DataTable,
  DataTableColumnHeader,
  type DataTableColumnDef
} from '@/components/ui/data-table';
import {
  apiFetchCompanyInvoices,
  formatIdr,
  type CompanyInvoiceItem,
  type SessionData,
  type TenantOverviewData
} from '@/lib/api';
import { useI18n, type TranslationKey } from '@/lib/i18n';

export type AccountTab = 'account' | 'subscription' | 'preferences' | 'security';

interface AccountViewProps {
  session: SessionData;
  overview: TenantOverviewData;
  initialTab?: AccountTab;
  activeTab?: AccountTab;
  onTabChange?: (tab: AccountTab) => void;
}

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  period: string;
  seats: number;
  total: number;
  status: string;
}

const invoiceCol = createDataTableColumnHelper<InvoiceRow>();

const accountNavItems: Array<{
  id: AccountTab;
  labelKey: TranslationKey;
  icon: typeof User;
  badge?: string;
}> = [
  { id: 'account', labelKey: 'account.navAccount', icon: User },
  { id: 'subscription', labelKey: 'account.navSubscription', icon: CreditCard },
  { id: 'preferences', labelKey: 'account.navPreferences', icon: SlidersHorizontal },
  { id: 'security', labelKey: 'account.navSecurity', icon: ShieldCheck }
];

export function AccountView({
  session,
  overview,
  initialTab = 'account',
  activeTab: controlledTab,
  onTabChange
}: AccountViewProps) {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale, t } = useI18n();
  const [internalTab, setInternalTab] = useState<AccountTab>(initialTab);
  const activeTab = controlledTab ?? internalTab;

  const setActiveTab = (next: AccountTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };
  const [rawInvoices, setRawInvoices] = useState<CompanyInvoiceItem[]>([]);

  useEffect(() => {
    if (activeTab !== 'subscription' || !session.token || !overview.company.id) return;
    void apiFetchCompanyInvoices(session.token, overview.company.id)
      .then((list) => setRawInvoices(list))
      .catch(() => setRawInvoices([]));
  }, [activeTab, session.token, overview.company.id]);

  const invoiceRows = useMemo<InvoiceRow[]>(
    () =>
      rawInvoices.map((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        period: `${inv.periodStart} → ${inv.periodEnd}`,
        seats: inv.seats ?? 0,
        total: inv.amountIdr,
        status: inv.status
      })),
    [rawInvoices]
  );

  const invoiceColumns = useMemo<Array<DataTableColumnDef<InvoiceRow>>>(
    () => [
      invoiceCol.accessor('invoiceNumber', {
        id: 'invoiceNumber',
        meta: { label: t('account.invoicesColNumber'), className: 'font-mono text-xs font-medium' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('account.invoicesColNumber')} />
        ),
        cell: (info) => info.getValue()
      }),
      invoiceCol.accessor('period', {
        id: 'period',
        meta: { label: t('account.invoicesColPeriod'), className: 'text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('account.invoicesColPeriod')} />
        ),
        cell: (info) => info.getValue()
      }),
      invoiceCol.accessor('seats', {
        id: 'seats',
        meta: { label: t('account.invoicesColSeats'), className: 'tabular-nums text-xs' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('account.invoicesColSeats')} />
        ),
        cell: (info) => info.getValue()
      }),
      invoiceCol.accessor('total', {
        id: 'total',
        meta: { label: t('account.invoicesColTotal'), className: 'tabular-nums text-xs font-medium' },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('account.invoicesColTotal')} />
        ),
        cell: (info) => formatIdr(info.getValue())
      }),
      invoiceCol.accessor('status', {
        id: 'status',
        filterFn: 'multiValue',
        meta: { label: t('account.invoicesColStatus') },
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('account.invoicesColStatus')} />
        ),
        cell: (info) => (
          <Badge variant="outline" className="capitalize text-[11px]">
            {info.getValue()}
          </Badge>
        )
      })
    ],
    [t]
  );

  const activeSeats = overview.employees.filter((e) => e.countsForBilling).length;
  const sub = overview.subscription;
  const planType = sub?.planType ?? overview.company.planType ?? 'per_seat';
  const unitPrice = sub?.priceIdr ?? overview.company.priceIdr ?? 15000;
  const minSeats = sub?.minSeats ?? overview.company.minSeats ?? 5;
  const billedSeats = planType === 'per_seat' ? Math.max(minSeats, activeSeats) : activeSeats;
  const monthlyTotal =
    planType === 'monthly'
      ? unitPrice
      : planType === 'yearly'
        ? Math.round(unitPrice / 12)
        : billedSeats * unitPrice;
  const effectiveStatus = sub?.status ?? overview.company.effectiveStatus ?? overview.company.subscriptionStatus;
  const activeUntil =
    effectiveStatus === 'trial'
      ? (sub?.trialEndsAt ?? overview.company.trialEndsAt)
      : (sub?.currentPeriodEnd ?? overview.company.currentPeriodEnd ?? null);
  const formattedUntil = activeUntil
    ? new Date(activeUntil).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : t('sub.unlimited');

  return (
    <div className="flex w-full min-w-0 flex-col gap-5 p-4 lg:p-6">
      <div className="space-y-0.5">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <BadgeCheck className="size-4" />
          {t('account.title')}
        </h2>
        <p className="text-xs text-muted-foreground">{t('account.desc')}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[210px_1fr] items-start">
        {/* Account Settings Sub-Navigation */}
        <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
          {accountNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className="size-3.5 shrink-0" />
                <span className="truncate">{t(item.labelKey)}</span>
                {item.badge && (
                  <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Settings Content */}
        <div className="min-w-0 space-y-5">
          {activeTab === 'account' && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">{t('account.profileTitle')}</CardTitle>
                  <CardDescription>{t('account.profileDesc')}</CardDescription>
                </CardHeader>
                <CardContent className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-muted-foreground">{t('account.fullName')}</p>
                    <p className="font-medium mt-0.5">{session.user.name}</p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-muted-foreground">{t('account.username')}</p>
                    <p className="font-mono font-medium mt-0.5">@{session.user.username}</p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-muted-foreground">{t('account.email')}</p>
                    <p className="font-medium mt-0.5">{session.user.email}</p>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <p className="text-muted-foreground">{t('account.phone')}</p>
                    <p className="font-medium mt-0.5">
                      {session.user.phone ?? t('common.notFilled')}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border p-3 sm:col-span-2 flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground">{t('account.platformAccess')}</p>
                      <p className="font-medium mt-0.5">
                        {session.user.isPlatformAdmin ? t('account.yes') : t('account.no')}
                      </p>
                    </div>
                    {session.user.isPlatformAdmin && (
                      <Badge variant="default" className="gap-1 text-[10px]">
                        <ShieldCheck className="size-3" />
                        {t('nav.platformAdmin')}
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">{t('account.activeMemberships')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {session.companies.map((c) => (
                    <div
                      key={c.companyId}
                      className="rounded-lg border border-border p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-medium">{c.companyName}</p>
                        <p className="text-muted-foreground font-mono">
                          {c.employeeCode} · {c.subscriptionStatus}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        {c.roles.map((role) => (
                          <Badge key={role} variant="secondary" className="text-[11px]">
                            {role}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </>
          )}

          {activeTab === 'subscription' && (
            <>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <CreditCard className="size-4" />
                      {t('billing.title')}
                    </CardTitle>
                    <Badge variant="secondary" className="uppercase text-[10px]">
                      {effectiveStatus}
                    </Badge>
                  </div>
                  <CardDescription>{t('billing.desc')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-4 gap-3">
                    <div className="rounded-lg border border-border p-3.5">
                      <p className="text-xs text-muted-foreground">{t('sub.currentPlanLabel')}</p>
                      <p className="text-sm font-semibold mt-1.5">{t(`sub.plan_${planType}`)}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
                        {formatIdr(unitPrice)}{' '}
                        {planType === 'yearly'
                          ? t('sub.perYearUnit')
                          : planType === 'monthly'
                            ? t('sub.perMonthUnit')
                            : t('sub.perSeatUnit')}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border p-3.5">
                      <p className="text-xs text-muted-foreground">{t('billing.billableStaff')}</p>
                      <p className="text-2xl font-semibold tabular-nums mt-1">{activeSeats}</p>
                      {planType === 'per_seat' && (
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {t('sub.minSeatsHint', { count: minSeats })}
                        </p>
                      )}
                    </div>
                    <div className="rounded-lg border border-border p-3.5">
                      <p className="text-xs text-muted-foreground">{t('sub.periodEndLabel')}</p>
                      <p className="text-sm font-semibold mt-1.5">{formattedUntil}</p>
                    </div>
                    <div className="rounded-lg border border-border p-3.5">
                      <p className="text-xs text-muted-foreground">{t('billing.estTotal')}</p>
                      <p className="text-2xl font-semibold tabular-nums mt-1">
                        {formatIdr(monthlyTotal)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileText className="size-4" />
                    {t('account.invoicesTitle')}
                  </CardTitle>
                  <CardDescription>{t('account.invoicesDesc')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <DataTable
                    columns={invoiceColumns}
                    data={invoiceRows}
                    getRowId={(row) => row.id}
                    filters={[
                      {
                        id: 'status',
                        label: t('account.invoicesColStatus'),
                        options: [
                          { value: 'paid', label: t('admin.invoiceStatus_paid') },
                          { value: 'unpaid', label: t('admin.invoiceStatus_unpaid') },
                          { value: 'void', label: t('admin.invoiceStatus_void') }
                        ]
                      }
                    ]}
                    searchPlaceholder={t('table.searchPlaceholder')}
                    emptyMessage={
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-foreground">
                          {t('account.invoicesEmptyTitle')}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {t('account.invoicesEmptyDesc')}
                        </p>
                      </div>
                    }
                  />
                </CardContent>
              </Card>
            </>
          )}

          {activeTab === 'preferences' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">{t('account.prefsTitle')}</CardTitle>
                <CardDescription>{t('account.prefsDesc')}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                <div className="flex items-center gap-1.5 rounded-lg border border-border p-1">
                  <Languages className="size-3.5 ml-2 text-muted-foreground" />
                  <Button
                    type="button"
                    size="sm"
                    variant={locale === 'en' ? 'default' : 'ghost'}
                    className="h-7 px-2.5 text-xs"
                    onClick={() => setLocale('en')}
                  >
                    EN
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={locale === 'id' ? 'default' : 'ghost'}
                    className="h-7 px-2.5 text-xs"
                    onClick={() => setLocale('id')}
                  >
                    ID
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={toggleTheme}
                  className="h-9 gap-2 text-xs"
                >
                  {theme === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
                  <span>{theme === 'dark' ? t('common.lightMode') : t('common.darkMode')}</span>
                </Button>
              </CardContent>
            </Card>
          )}

          {activeTab === 'security' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <ShieldCheck className="size-4" />
                  {t('account.securityTitle')}
                </CardTitle>
                <CardDescription>{t('account.securityDesc')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-lg border border-border bg-muted/30 p-3.5 text-xs text-muted-foreground">
                  {t('account.securityNote')}
                </div>
                <div className="space-y-2">
                  {(
                    [
                      'roadmap.settingsItem1',
                      'roadmap.settingsItem2',
                      'roadmap.settingsItem3'
                    ] as TranslationKey[]
                  ).map((key) => (
                    <div
                      key={key}
                      className="flex items-start gap-2.5 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs"
                    >
                      <CheckCircle2 className="size-3.5 mt-0.5 shrink-0 text-muted-foreground" />
                      <span>{t(key)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
