import { AlertTriangle, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';

interface SubscriptionBannerProps {
  companyName: string;
}

export function SubscriptionBanner({ companyName }: SubscriptionBannerProps) {
  const { t } = useI18n();
  const whatsappText = encodeURIComponent(
    `Halo tim Qubera, langganan untuk ${companyName} telah berakhir. Saya ingin melanjutkan berlangganan.`
  );
  const whatsappUrl = `https://wa.me/6285891851126?text=${whatsappText}`;

  return (
    <div className="mx-4 mt-4 lg:mx-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/60 px-4 py-3 text-xs">
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-foreground" />
        <div className="min-w-0 space-y-0.5">
          <p className="font-semibold text-foreground">{t('sub.expiredTitle')}</p>
          <p className="text-muted-foreground">{t('sub.expiredDesc')}</p>
        </div>
      </div>
      <Button asChild size="sm" variant="default" className="h-8 gap-1.5 shrink-0">
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
          <MessageCircle className="size-3.5" />
          <span>{t('sub.contactWhatsapp')}</span>
        </a>
      </Button>
    </div>
  );
}
