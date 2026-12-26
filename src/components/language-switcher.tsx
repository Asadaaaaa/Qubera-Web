import { Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { useI18n } from '@/lib/i18n';

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-xs font-medium uppercase"
          aria-label={t('common.language')}
        >
          <Languages className="size-3.5" />
          <span>{locale}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-36">
        <DropdownMenuItem
          onClick={() => setLocale('en')}
          className="cursor-pointer justify-between text-xs"
        >
          <span>English</span>
          <span className="font-mono text-[10px] text-muted-foreground">
            {locale === 'en' ? 'EN ✓' : 'EN'}
          </span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setLocale('id')}
          className="cursor-pointer justify-between text-xs"
        >
          <span>Bahasa Indonesia</span>
          <span className="font-mono text-[10px] text-muted-foreground">
            {locale === 'id' ? 'ID ✓' : 'ID'}
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
