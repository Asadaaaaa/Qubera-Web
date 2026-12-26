import { Fragment, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type Column,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type PaginationState,
  type RowData,
  type SortingState
} from '@tanstack/react-table';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
  Search,
  SlidersHorizontal
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export interface DataTableColumnMeta {
  label?: string;
  className?: string;
  headerClassName?: string;
}

export interface DataTableFilterGroup {
  id: string;
  label: string;
  options: Array<{ value: string; label: string }>;
}

/**
 * Multi-value filter matcher: handles both single strings ("active")
 * and comma-separated lists ("owner, admin") case-insensitively.
 */
function multiValueFilterFn(
  row: { getValue: (columnId: string) => unknown },
  columnId: string,
  filterValue: unknown
): boolean {
  if (!Array.isArray(filterValue) || filterValue.length === 0) return true;
  const raw = String(row.getValue(columnId) ?? '').trim().toLowerCase();
  if (!raw) return false;
  const tokens = raw.split(',').map((t) => t.trim()).filter(Boolean);
  return filterValue.some((val) => {
    const target = String(val).trim().toLowerCase();
    return raw === target || tokens.includes(target);
  });
}

export const dataTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
    multiValue: multiValueFilterFn
  },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
    basic: sortFn_basic,
    datetime: sortFn_datetime
  },
  columnMeta: {} as DataTableColumnMeta
});

export type DataTableFeatures = typeof dataTableFeatures;
export type DataTableColumnDef<TData extends RowData> = ColumnDef<
  DataTableFeatures,
  TData,
  any
>;

export function createDataTableColumnHelper<TData extends RowData>() {
  return createColumnHelper<DataTableFeatures, TData>();
}

interface DataTableColumnHeaderProps<TData extends RowData> {
  column: Column<DataTableFeatures, TData, any>;
  title: string;
  className?: string;
}

export function DataTableColumnHeader<TData extends RowData>({
  column,
  title,
  className
}: DataTableColumnHeaderProps<TData>) {
  if (!column.getCanSort()) {
    return <span className={className}>{title}</span>;
  }

  const sorted = column.getIsSorted();
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className={cn('-ml-2.5 h-8 gap-1.5 px-2.5 text-xs font-medium', className)}
      onClick={() => column.toggleSorting(sorted === 'asc')}
    >
      <span>{title}</span>
      {sorted === 'asc' ? (
        <ArrowUp className="size-3.5" />
      ) : sorted === 'desc' ? (
        <ArrowDown className="size-3.5" />
      ) : (
        <ArrowUpDown className="size-3.5 text-muted-foreground" />
      )}
    </Button>
  );
}

export interface DataTableRowAction {
  id: string;
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  title?: string;
  destructive?: boolean;
  separatorBefore?: boolean;
}

interface DataTableRowActionsProps {
  actions: DataTableRowAction[];
  menuLabel?: string;
}

/**
 * Standard Qubera row-action renderer:
 * - 1 action  -> single inline icon button
 * - >1 action -> 3-dots (MoreHorizontal) DropdownMenu
 * Always stops event propagation so clicking actions never triggers `onRowClick`.
 */
export function DataTableRowActions({ actions, menuLabel }: DataTableRowActionsProps) {
  const { t } = useI18n();
  if (actions.length === 0) return null;

  if (actions.length === 1) {
    const action = actions[0]!;
    return (
      <div
        className="flex items-center justify-end"
        data-stop-row-click="true"
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(
            'size-8',
            action.destructive &&
              'text-muted-foreground hover:bg-destructive/10 hover:text-destructive'
          )}
          disabled={action.disabled}
          onClick={action.onSelect}
          aria-label={action.title ?? action.label}
          title={action.title ?? action.label}
        >
          {action.icon}
        </Button>
      </div>
    );
  }

  return (
    <div
      className="flex items-center justify-end"
      data-stop-row-click="true"
      onClick={(e) => e.stopPropagation()}
    >
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={menuLabel ?? t('table.openActions')}
            title={menuLabel ?? t('table.openActions')}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-44"
          onClick={(e) => e.stopPropagation()}
        >
          {actions.map((action) => (
            <Fragment key={action.id}>
              {action.separatorBefore && <DropdownMenuSeparator />}
              <DropdownMenuItem
                disabled={action.disabled}
                title={action.title}
                onSelect={() => {
                  if (!action.disabled) action.onSelect();
                }}
                className={cn(
                  'cursor-pointer gap-2 text-xs',
                  action.destructive &&
                    'text-destructive focus:bg-destructive/10 focus:text-destructive'
                )}
              >
                <span className="flex size-3.5 shrink-0 items-center justify-center">
                  {action.icon}
                </span>
                <span className="truncate">{action.label}</span>
              </DropdownMenuItem>
            </Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function isInteractiveClickTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      'button, a, input, select, textarea, [role="menuitem"], [role="checkbox"], [data-slot="dropdown-menu-content"], [data-stop-row-click="true"]'
    )
  );
}

interface DataTableProps<TData extends RowData> {
  columns: Array<DataTableColumnDef<TData>>;
  data: TData[];
  searchPlaceholder?: string;
  filters?: DataTableFilterGroup[];
  actionBar?: ReactNode;
  showToolbar?: boolean;
  showPagination?: boolean;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  emptyMessage?: ReactNode;
  getRowId?: (row: TData, index: number) => string;
  onRowClick?: (row: TData) => void;
  initialColumnVisibility?: ColumnVisibilityState;
  className?: string;
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  searchPlaceholder,
  filters: _filters,
  actionBar,
  showToolbar = true,
  showPagination = true,
  defaultPageSize = 10,
  pageSizeOptions = [5, 10, 20, 50],
  emptyMessage,
  getRowId,
  onRowClick,
  initialColumnVisibility,
  className
}: DataTableProps<TData>) {
  const { t } = useI18n();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState<string>('');
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>(
    () => initialColumnVisibility ?? {}
  );
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: defaultPageSize
  });

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    getRowId,
    globalFilterFn: 'includesString',
    state: {
      sorting,
      columnFilters,
      globalFilter,
      columnVisibility,
      pagination
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: (updater) => {
      setColumnFilters(updater);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    onGlobalFilterChange: (updater) => {
      setGlobalFilter(updater);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination
  });

  const visibleColumns = table.getAllLeafColumns().filter((col) => col.getCanHide());
  const rows = table.getRowModel().rows;
  const totalFiltered = table.getRowCount();
  const pageCount = Math.max(1, table.getPageCount());
  const currentPage = table.state.pagination.pageIndex + 1;
  const currentPageSize = table.state.pagination.pageSize;

  function handleRowClick(e: MouseEvent<HTMLTableRowElement>, rowData: TData) {
    if (!onRowClick || isInteractiveClickTarget(e.target)) return;
    onRowClick(rowData);
  }

  function handleRowKeyDown(e: KeyboardEvent<HTMLTableRowElement>, rowData: TData) {
    if (!onRowClick || isInteractiveClickTarget(e.target)) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onRowClick(rowData);
    }
  }

  return (
    <div className={cn('space-y-3', className)}>
      {(showToolbar || actionBar) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {showToolbar && (
            <div className="flex items-center gap-2">
              <div className="relative w-44 sm:w-52">
                <Search className="pointer-events-none absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
                <Input
                  placeholder={searchPlaceholder ?? t('table.searchPlaceholder')}
                  value={globalFilter}
                  onChange={(e) => table.setGlobalFilter(e.target.value)}
                  className="h-8 pl-8 text-xs"
                />
              </div>

              {visibleColumns.length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-8 shrink-0"
                      aria-label={t('table.toggleColumns')}
                      title={t('table.toggleColumns')}
                    >
                      <SlidersHorizontal className="size-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-44">
                    <DropdownMenuLabel className="text-xs font-medium">
                      {t('table.toggleColumns')}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {visibleColumns.map((column) => {
                      const label = column.columnDef.meta?.label ?? column.id;
                      return (
                        <DropdownMenuCheckboxItem
                          key={column.id}
                          checked={column.getIsVisible()}
                          onSelect={(e) => e.preventDefault()}
                          onCheckedChange={(value) => column.toggleVisibility(Boolean(value))}
                          className="cursor-pointer text-xs"
                        >
                          {label}
                        </DropdownMenuCheckboxItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          )}

          {actionBar && (
            <div className="ml-auto flex flex-wrap items-center gap-2">
              {actionBar}
            </div>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-md border border-border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={header.column.columnDef.meta?.headerClassName}
                  >
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length > 0 ? (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick ? (e) => handleRowClick(e, row.original) : undefined}
                  onKeyDown={onRowClick ? (e) => handleRowKeyDown(e, row.original) : undefined}
                  className={cn(
                    onRowClick &&
                      'cursor-pointer transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cell.column.columnDef.meta?.className}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={Math.max(1, table.getVisibleLeafColumns().length)}
                  className="whitespace-normal py-10 px-4 text-center text-xs text-muted-foreground"
                >
                  {emptyMessage ?? t('table.noResults')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {showPagination && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-0.5 text-xs text-muted-foreground">
          <div className="tabular-nums">{t('table.totalRows', { count: totalFiltered })}</div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-2">
              <span className="whitespace-nowrap">{t('table.rowsPerPage')}</span>
              <Select
                value={String(currentPageSize)}
                onValueChange={(value) => table.setPageSize(Number(value))}
              >
                <SelectTrigger size="sm" className="h-8 w-[68px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent side="top">
                  {pageSizeOptions.map((size) => (
                    <SelectItem key={size} value={String(size)} className="text-xs">
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="whitespace-nowrap font-medium text-foreground tabular-nums">
              {t('table.pageOf', { page: currentPage, total: pageCount })}
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="hidden size-8 sm:inline-flex"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
                aria-label={t('table.firstPage')}
              >
                <ChevronsLeft className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                aria-label={t('table.prevPage')}
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                aria-label={t('table.nextPage')}
              >
                <ChevronRight className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="hidden size-8 sm:inline-flex"
                onClick={() => table.setPageIndex(pageCount - 1)}
                disabled={!table.getCanNextPage()}
                aria-label={t('table.lastPage')}
              >
                <ChevronsRight className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
