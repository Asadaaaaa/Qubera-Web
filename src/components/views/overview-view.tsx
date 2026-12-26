import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { AttendanceChart } from '@/components/attendance-chart';
import { SectionCards } from '@/components/section-cards';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { TenantOverviewData } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface OverviewViewProps {
  overview: TenantOverviewData;
}

export function OverviewView({ overview }: OverviewViewProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');

  const filteredEmployees = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return overview.employees;
    return overview.employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.username.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q)
    );
  }, [overview.employees, query]);

  const filteredBranches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return overview.branches;
    return overview.branches.filter(
      (b) => b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q)
    );
  }, [overview.branches, query]);

  return (
    <div className="flex flex-col gap-5 py-5">
      <SectionCards overview={overview} />
      <AttendanceChart />

      <div className="px-4 lg:px-6">
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">{t('overview.tableTitle')}</CardTitle>
              <CardDescription>
                {t('overview.tableDesc', { company: overview.company.name })}
              </CardDescription>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
              <Input
                placeholder={t('common.searchPlaceholder')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-8 h-8 text-xs"
              />
            </div>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="employees">
              <TabsList className="mb-3">
                <TabsTrigger value="employees">
                  {t('overview.tabEmployees', { count: overview.employees.length })}
                </TabsTrigger>
                <TabsTrigger value="branches">
                  {t('overview.tabBranches', { count: overview.branches.length })}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="employees">
                <div className="rounded-md border border-border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('overview.colCode')}</TableHead>
                        <TableHead>{t('overview.colName')}</TableHead>
                        <TableHead>{t('overview.colIdentity')}</TableHead>
                        <TableHead>{t('overview.colBranches')}</TableHead>
                        <TableHead>{t('overview.colRoles')}</TableHead>
                        <TableHead>{t('overview.colStatus')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredEmployees.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                            {t('overview.emptyEmployees')}
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredEmployees.map((emp) => (
                          <TableRow key={emp.id}>
                            <TableCell className="font-mono text-xs">{emp.employeeCode}</TableCell>
                            <TableCell className="font-medium">{emp.name}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              @{emp.username} · {emp.email}
                            </TableCell>
                            <TableCell className="text-xs">
                              {emp.branches.map((b) => b.branchCode).join(', ') || '—'}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {emp.roles.map((r) => (
                                  <Badge key={r} variant="secondary" className="text-[11px]">
                                    {r}
                                  </Badge>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="capitalize text-[11px]">
                                {emp.employmentStatus}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>

              <TabsContent value="branches">
                <div className="rounded-md border border-border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('common.code')}</TableHead>
                        <TableHead>{t('common.name')}</TableHead>
                        <TableHead>{t('common.address')}</TableHead>
                        <TableHead>{t('common.timezone')}</TableHead>
                        <TableHead>{t('common.type')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredBranches.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                            {t('overview.emptyBranches')}
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredBranches.map((b) => (
                          <TableRow key={b.id}>
                            <TableCell className="font-mono text-xs font-medium">{b.code}</TableCell>
                            <TableCell className="font-medium">{b.name}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {b.address ?? t('common.notFilled')}
                            </TableCell>
                            <TableCell className="text-xs font-mono">{b.timezone}</TableCell>
                            <TableCell>
                              <Badge
                                variant={b.isHeadquarters ? 'default' : 'secondary'}
                                className="text-[11px]"
                              >
                                {b.isHeadquarters ? t('common.hq') : t('common.branch')}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
