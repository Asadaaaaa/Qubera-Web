import { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig
} from '@/components/ui/chart';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useI18n } from '@/lib/i18n';

const previewData = [
  { date: '13 Dec', onTime: 18, lateOrOut: 2 },
  { date: '14 Dec', onTime: 19, lateOrOut: 1 },
  { date: '15 Dec', onTime: 17, lateOrOut: 3 },
  { date: '16 Dec', onTime: 20, lateOrOut: 1 },
  { date: '17 Dec', onTime: 19, lateOrOut: 2 },
  { date: '18 Dec', onTime: 16, lateOrOut: 2 },
  { date: '19 Dec', onTime: 18, lateOrOut: 1 },
  { date: '20 Dec', onTime: 20, lateOrOut: 0 },
  { date: '21 Dec', onTime: 19, lateOrOut: 2 },
  { date: '22 Dec', onTime: 21, lateOrOut: 1 },
  { date: '23 Dec', onTime: 20, lateOrOut: 1 },
  { date: '24 Dec', onTime: 18, lateOrOut: 2 },
  { date: '25 Dec', onTime: 17, lateOrOut: 1 },
  { date: '26 Dec', onTime: 20, lateOrOut: 1 }
];

export function AttendanceChart() {
  const { locale, t } = useI18n();
  const [range, setRange] = useState<'7d' | '14d'>('14d');

  const chartConfig = useMemo<ChartConfig>(
    () => ({
      onTime: {
        label: t('chart.onTime'),
        color: 'var(--chart-1)'
      },
      lateOrOut: {
        label: t('chart.lateOrOut'),
        color: 'var(--chart-2)'
      }
    }),
    [t]
  );

  const filtered = useMemo(() => {
    const slice = range === '7d' ? previewData.slice(-7) : previewData;
    return slice.map((d) => ({
      ...d,
      label: locale === 'id' ? d.date.replace('Dec', 'Des') : d.date
    }));
  }, [range, locale]);

  return (
    <Card className="mx-4 lg:mx-6">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">{t('chart.title')}</CardTitle>
            <Badge variant="outline" className="text-[10px]">
              {t('chart.previewBadge')}
            </Badge>
          </div>
          <CardDescription>{t('chart.desc')}</CardDescription>
        </div>
        <CardAction>
          <Select value={range} onValueChange={(v) => setRange(v as '7d' | '14d')}>
            <SelectTrigger className="w-36 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="14d">{t('chart.range14')}</SelectItem>
              <SelectItem value="7d">{t('chart.range7')}</SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="pt-2">
        <ChartContainer config={chartConfig} className="aspect-auto h-[230px] w-full">
          <AreaChart data={filtered}>
            <defs>
              <linearGradient id="fillOnTime" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-onTime)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="var(--color-onTime)" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="fillLateOrOut" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-lateOrOut)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--color-lateOrOut)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
            <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
            <Area
              dataKey="lateOrOut"
              type="monotone"
              fill="url(#fillLateOrOut)"
              stroke="var(--color-lateOrOut)"
              stackId="a"
            />
            <Area
              dataKey="onTime"
              type="monotone"
              fill="url(#fillOnTime)"
              stroke="var(--color-onTime)"
              stackId="a"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
