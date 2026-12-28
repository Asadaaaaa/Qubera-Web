import { useState, type FormEvent } from 'react';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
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
import { apiCreatePlatformCompany, type PlatformPlanType } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface AddClientDialogProps {
  token: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => Promise<void>;
}

export function AddClientDialog({
  token,
  open,
  onOpenChange,
  onCreated
}: AddClientDialogProps) {
  const { t } = useI18n();
  const [companyName, setCompanyName] = useState('');
  const [companySlug, setCompanySlug] = useState('');
  const [hqName, setHqName] = useState('Kantor Pusat');
  const [planType, setPlanType] = useState<PlatformPlanType>('per_seat');
  const [priceIdr, setPriceIdr] = useState('15000');
  const [minSeats, setMinSeats] = useState('5');
  const [trialDays, setTrialDays] = useState('14');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerUsername, setOwnerUsername] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdInfo, setCreatedInfo] = useState<{
    companyName: string;
    username: string;
    temporaryPassword: string | null;
  } | null>(null);

  function resetForm() {
    setCompanyName('');
    setCompanySlug('');
    setHqName('Kantor Pusat');
    setPlanType('per_seat');
    setPriceIdr('15000');
    setMinSeats('5');
    setTrialDays('14');
    setContactName('');
    setContactPhone('');
    setOwnerName('');
    setOwnerUsername('');
    setOwnerEmail('');
    setOwnerPhone('');
    setOwnerPassword('');
    setCreatedInfo(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const parsedTrial = trialDays.trim() === '' ? null : Number(trialDays);
      const res = await apiCreatePlatformCompany(token, {
        companyName: companyName.trim(),
        companySlug: companySlug.trim() || undefined,
        headquartersName: hqName.trim() || 'Kantor Pusat',
        planType,
        priceIdr: Math.max(0, Number(priceIdr) || 0),
        minSeats: Math.max(1, Number(minSeats) || 5),
        trialDays: parsedTrial && Number.isFinite(parsedTrial) ? parsedTrial : null,
        contactName: contactName.trim() || undefined,
        contactPhone: contactPhone.trim() || undefined,
        ownerName: ownerName.trim(),
        ownerUsername: ownerUsername.trim().toLowerCase(),
        ownerEmail: ownerEmail.trim() || undefined,
        ownerPhone: ownerPhone.trim() || undefined,
        ownerPassword: ownerPassword || undefined
      });
      toast.success(t('admin.clientCreatedToast', { name: res.company.name }));
      setCreatedInfo({
        companyName: res.company.name,
        username: res.owner.username,
        temporaryPassword: res.temporaryPassword
      });
      await onCreated();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create client');
    } finally {
      setSubmitting(false);
    }
  }

  async function copyText(val: string) {
    await navigator.clipboard.writeText(val);
    toast.success(t('employees.copiedUsername'));
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) resetForm();
      }}
    >
      <DialogContent className="sm:max-w-lg w-[calc(100%-1.5rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader className="gap-1 pr-6 text-left">
          <DialogTitle className="text-base">
            {createdInfo ? t('employees.createdTitle') : t('admin.addClientTitle')}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {createdInfo
              ? t('employees.createdDesc', { name: createdInfo.companyName })
              : t('admin.addClientDesc')}
          </DialogDescription>
        </DialogHeader>

        {createdInfo ? (
          <div className="space-y-3 pt-1">
            <div className="grid gap-1">
              <Label className="text-xs">{t('admin.ownerUsername')}</Label>
              <div className="flex items-center gap-2">
                <Input readOnly value={createdInfo.username} className="h-8 font-mono text-xs" />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-8 shrink-0"
                  onClick={() => void copyText(createdInfo.username)}
                >
                  <Copy className="size-3.5" />
                </Button>
              </div>
            </div>
            {createdInfo.temporaryPassword && (
              <div className="grid gap-1">
                <Label className="text-xs">{t('employees.createdTempPassword')}</Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={createdInfo.temporaryPassword}
                    className="h-8 font-mono text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8 shrink-0"
                    onClick={() => void copyText(createdInfo.temporaryPassword!)}
                  >
                    <Copy className="size-3.5" />
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {t('employees.createdTempNote')}
                </p>
              </div>
            )}
            <DialogFooter className="pt-1">
              <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
                {t('common.done')}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-2.5 pt-1">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="grid gap-1">
                <Label className="text-xs">{t('admin.companyName')}</Label>
                <Input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="PT Lorem Ipsum"
                  className="h-8 text-xs"
                  required
                />
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">{t('admin.companySlug')}</Label>
                <Input
                  value={companySlug}
                  onChange={(e) =>
                    setCompanySlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                  }
                  placeholder="pt-lorem-ipsum"
                  className="h-8 font-mono text-xs"
                />
              </div>
            </div>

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
                  required
                />
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">{t('admin.minSeats')}</Label>
                <Input
                  type="number"
                  min={1}
                  value={minSeats}
                  onChange={(e) => setMinSeats(e.target.value)}
                  className="h-8 text-xs tabular-nums"
                  disabled={planType !== 'per_seat'}
                />
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="grid gap-1">
                <Label className="text-xs">{t('admin.hqName')}</Label>
                <Input
                  value={hqName}
                  onChange={(e) => setHqName(e.target.value)}
                  placeholder="Kantor Pusat"
                  className="h-8 text-xs"
                  required
                />
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">{t('admin.trialDays')}</Label>
                <Input
                  type="number"
                  min={1}
                  value={trialDays}
                  onChange={(e) => setTrialDays(e.target.value)}
                  placeholder="14"
                  className="h-8 text-xs tabular-nums"
                />
              </div>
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

            <div className="border-t border-border pt-2.5">
              <p className="mb-2 text-xs font-medium">{t('admin.ownerSection')}</p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="grid gap-1">
                  <Label className="text-xs">{t('admin.ownerName')}</Label>
                  <Input
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="John Doe"
                    className="h-8 text-xs"
                    required
                  />
                </div>
                <div className="grid gap-1">
                  <Label className="text-xs">{t('admin.ownerUsername')}</Label>
                  <Input
                    value={ownerUsername}
                    onChange={(e) =>
                      setOwnerUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''))
                    }
                    placeholder="johndoe"
                    className="h-8 font-mono text-xs"
                    required
                  />
                </div>
                <div className="grid gap-1">
                  <Label className="text-xs">{t('admin.ownerEmail')}</Label>
                  <Input
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="john.doe@example.com"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="grid gap-1">
                  <Label className="text-xs">{t('admin.ownerPhone')}</Label>
                  <Input
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="085123456789"
                    className="h-8 text-xs"
                  />
                </div>
              </div>
              <div className="mt-2.5 grid gap-1">
                <Label className="text-xs">{t('admin.ownerPassword')}</Label>
                <Input
                  type="password"
                  minLength={8}
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder={t('employees.passwordOptionalPlaceholder')}
                  className="h-8 text-xs"
                />
                <p className="text-[11px] text-muted-foreground">
                  {t('employees.passwordOptionalHint')}
                </p>
              </div>
            </div>

            <DialogFooter className="pt-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                {t('common.cancel')}
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? t('common.saving') : t('admin.addClientBtn')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
