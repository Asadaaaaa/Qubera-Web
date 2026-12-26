import { useState } from 'react';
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

const previewData = [
  { date: '13 Des', tepatWaktu: 18, terlambat: 2 },
  { date: '14 Des', tepatWaktu: 19, terlambat: 1 },
  { date: '15 Des', tepatWaktu: 17, terlambat: 3 },
  { date: '16 Des', tepatWaktu: 20, terlambat: 1 },
  { date: '17 Des', tepatWaktu: 19, terlambat: 2 },
  { date: '18 Des', tepatWaktu: 16, terlambat: 2 },
  { date: '19 Des', tepatWaktu: 18, terlambat: 1 },
  { date: '20 Des', tepatWaktu: 20, terlambat: 0 },
  { date: '21 Des', tepatWaktu: 19, terlambat: 2 },
  { date: '22 Des', tepatWaktu: 21, terlambat: 1 },
  { date: '23 Des', tepatWaktu: 20, terlambat: 1 },
  { date: '24 Des', tepatWaktu: 18, terlambat: 2 },
  { date: '25 Des', tepatWaktu: 17, terlambat: 1 },
  { date: '26 Des', tepatWaktu: 20, terlambat: 1 }
];

const chartConfig = {
  tepatWaktu: {
    label: 'Tepat Waktu',
    color: 'var(--chart-1)'
  },
  terlambat: {
    label: 'Luar Radius / Terlambat',
    color: 'var(--chart-2)'
  }
} satisfies ChartConfig;

export function AttendanceChart() {
  const [range, setRange] = useState<'7d' | '14d'>('14d');
  const filtered = range === '7d' ? previewData.slice(-7) : previewData;

  return (
    <Card className="mx-4 lg:mx-6">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">Tren Kehadiran</CardTitle>
            <Badge variant="outline" className="text-[10px]">
              Preview P1 (Data Ilustrasi)
            </Badge>
          </div>
          <CardDescription>
            Grafik kehadiran radius & approval luar kantor akan tersambung saat modul P1 aktif.
          </CardDescription>
        </div>
        <CardAction>
          <Select value={range} onValueChange={(v) => setRange(v as '7d' | '14d')}>
            <SelectTrigger className="w-36 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="14d">14 hari terakhir</SelectItem>
              <SelectItem value="7d">7 hari terakhir</SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="pt-2">
        <ChartContainer config={chartConfig} className="aspect-auto h-[230px] w-full">
          <AreaChart data={filtered}>
            <defs>
              <linearGradient id="fillTepatWaktu" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-tepatWaktu)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="var(--color-tepatWaktu)" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="fillTerlambat" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-terlambat)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--color-terlambat)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
            <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
            <Area
              dataKey="terlambat"
              type="monotone"
              fill="url(#fillTerlambat)"
              stroke="var(--color-terlambat)"
              stackId="a"
            />
            <Area
              dataKey="tepatWaktu"
              type="monotone"
              fill="url(#fillTepatWaktu)"
              stroke="var(--color-tepatWaktu)"
              stackId="a"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

