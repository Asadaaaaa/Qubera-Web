import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  apiFetchPlatformCompanyDetail,
  apiUpdatePlatformCompany,
  formatIdr,
  type PlatformCompanyDetail,
  type PlatformCompanyItem,
  type PlatformPlanType
} from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface ClientDetailDialogProps {
  token: string;
  company: PlatformCompanyItem | null;
  onClose: () => void;
  onUpdated: () => Promise<void>;
  onOpenInvoice: (company: PlatformCompanyItem) => void;
}

export function ClientDetailDialog({
  token,
  company,
  onClose,
  onUpdated,
  onOpenInvoice
}: ClientDetailDialogProps) {
  const { locale, t } = useI18n();
  const [tab, setTab] = useState<'profile' | 'subscription' | 'invoices'>('profile');
  const [detail, setDetail] = useState<PlatformCompanyDetail | null>(null);
  const [name, setName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [planType, setPlanType] = useState<PlatformPlanType>('per_seat');
  const [priceIdr, setPriceIdr] = useState('15000');
  const [minSeats, setMinSeats] = useState('5');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!company) {
      setDetail(null);
      return;
    }
    setTab('profile');
    setName(company.name);
    setContactName(company.contactName ?? '');
    setContactPhone(company.contactPhone ?? '');
    setNotes(company.notes ?? '');
    setPlanType(company.planType);
    setPriceIdr(String(company.priceIdr));
    setMinSeats(String(company.minSeats));
    void apiFetchPlatformCompanyDetail(token, company.id)
      .then((res) => setDetail(res))
      .catch(() => {});
  }, [company, token]);

  async function handleSave() {
    if (!company) return;
    setSaving(true);
    try {
      await apiUpdatePlatformCompany(token, company.id, {
        name: name.trim(),
        planType,
        priceIdr: Math.max(0, Number(priceIdr) || 0),
        minSeats: Math.max(1, Number(minSeats) || 1),
        contactName: contactName.trim() || null,
        contactPhone: contactPhone.trim() || null,
        notes: notes.trim() || null
      });
      toast.success(t('admin.clientUpdatedToast'));
      await onUpdated();
      const refreshed = await apiFetchPlatformCompanyDetail(token, company.id);
      setDetail(refreshed);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update client');
    } finally {
      setSaving(false);
    }
  }

  const formatDate = (value: string | null) => {
    if (!value) return t('sub.unlimited');
    return new Date(value).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <Dialog
      open={Boolean(company)}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg w-[calc(100%-1.5rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {company && (
          <>
            <DialogHeader className="gap-1 pr-6 text-left">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base">{company.name}</DialogTitle>
                <Badge variant="outline" className="text-[10px]">
                  {t(`sub.status_${company.effectiveStatus}`)}
                </Badge>
              </div>
              <DialogDescription className="font-mono text-xs">{company.slug}</DialogDescription>
            </DialogHeader>

            <div className="flex gap-1 border-b border-border pb-2">
              {(['profile', 'subscription', 'invoices'] as const).map((key) => (
                <Button
                  key={key}
                  type="button"
                  size="sm"
                  variant={tab === key ? 'default' : 'ghost'}
                  className="h-7 text-xs"
                  onClick={() => setTab(key)}
                >
                  {key === 'profile'
                    ? t('admin.detailTabProfile')
                    : key === 'subscription'
                      ? t('admin.detailTabSubscription')
                      : t('admin.detailTabInvoices')}
                </Button>
              ))}
            </div>

            {tab === 'profile' && (
              <div className="grid gap-2.5 pt-1 text-xs">
                <div className="grid gap-1">
                  <Label className="text-xs">{t('admin.companyName')}</Label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="grid gap-1">
                    <Label className="text-xs">{t('admin.contactName')}</Label>
                    <Input
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Jane Doe"
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-xs">{t('admin.contactPhone')}</Label>
                    <Input
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="085123456789"
                      className="h-8 text-xs"
                    />
                  </div>
                </div>
                <div className="grid gap-1">
                  <Label className="text-xs">{t('admin.notes')}</Label>
                  <Input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Lorem ipsum dolor sit amet"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-md border border-border p-2.5">
                    <p className="text-[11px] text-muted-foreground">{t('admin.colOwner')}</p>
                    <p className="mt-0.5 font-medium truncate">
                      {company.owner?.name ?? '—'}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground truncate">
                      @{company.owner?.username ?? '—'}
                    </p>
                  </div>
                  <div className="rounded-md border border-border p-2.5">
                    <p className="text-[11px] text-muted-foreground">{t('admin.colSeats')}</p>
                    <p className="mt-0.5 font-medium tabular-nums">
                      {company.activeSeats} · {company.branchCount} {t('nav.branches')}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {tab === 'subscription' && (
              <div className="grid gap-2.5 pt-1 text-xs">
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <div className="grid gap-1">
                    <Label className="text-xs">{t('admin.planType')}</Label>
                    <Select
                      value={planType}
                      onValueChange={(v) => setPlanType(v as PlatformPlanType)}
                    >
                      <SelectTrigger size="sm" className="w-full text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="per_seat" className="text-xs">
                          {t('sub.plan_per_seat')}
                        </SelectItem>
                        <SelectItem value="monthly" className="text-xs">
                          {t('sub.plan_monthly')}
                        </SelectItem>
                        <SelectItem value="yearly" className="text-xs">
                          {t('sub.plan_yearly')}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-xs">{t('admin.priceIdr')}</Label>
                    <Input
                      type="number"
                      min={0}
                      value={priceIdr}
                      onChange={(e) => setPriceIdr(e.target.value)}
                      className="h-8 text-xs tabular-nums"
                    />
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-xs">{t('admin.minSeats')}</Label>
                    <Input
                      type="number"
                      min={1}
                      value={minSeats}
                      onChange={(e) => setMinSeats(e.target.value)}
                      disabled={planType !== 'per_seat'}
                      className="h-8 text-xs tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-md border border-border p-2.5">
                    <p className="text-[11px] text-muted-foreground">{t('sub.periodEndLabel')}</p>
                    <p className="mt-0.5 font-medium">
                      {formatDate(
                        company.effectiveStatus === 'trial'
                          ? company.trialEndsAt
                          : company.currentPeriodEnd
                      )}
                    </p>
                  </div>
                  <div className="rounded-md border border-border p-2.5">
                    <p className="text-[11px] text-muted-foreground">{t('admin.kpiEstMrr')}</p>
                    <p className="mt-0.5 font-medium tabular-nums">
                      {formatIdr(company.estimatedMonthlyIdr)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {tab === 'invoices' && (
              <div className="space-y-2.5 pt-1 text-xs">
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onOpenInvoice(company)}
                  >
                    {t('admin.actionInvoice')}
                  </Button>
                </div>
                {detail?.invoices && detail.invoices.length > 0 ? (
                  <div className="max-h-56 space-y-1.5 overflow-y-auto">
                    {detail.invoices.map((inv) => (
                      <div
                        key={inv.id}
                        className="flex items-center justify-between gap-2 rounded-md border border-border p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="font-mono font-medium">{inv.invoiceNumber}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {inv.periodStart} → {inv.periodEnd}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-medium tabular-nums">{formatIdr(inv.amountIdr)}</p>
                          <Badge variant="outline" className="text-[10px]">
                            {t(`admin.invoiceStatus_${inv.status}`)}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-6 text-center text-muted-foreground">
                    {t('account.invoicesEmptyTitle')}
                  </p>
                )}
              </div>
            )}

            <DialogFooter className="pt-2">
              {tab !== 'invoices' && (
                <Button
                  type="button"
                  size="sm"
                  disabled={saving}
                  onClick={() => void handleSave()}
                >
                  {saving ? t('common.saving') : t('admin.saveChanges')}
                </Button>
              )}
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                {t('common.done')}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
