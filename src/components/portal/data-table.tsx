"use client";

import { cn } from "cn";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, Columns3Icon } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { buildHref } from "@/lib/query-string";

export interface DataTableColumn<TRow> {
  id: string;
  /** Shown in the header and in the Columns menu. */
  header: string;
  cell: (row: TRow) => ReactNode;
  /** The `sort` value this column sorts by. Leave out for a column that cannot be sorted. */
  sortKey?: string;
  /** An actions column cannot be hidden and has a visually hidden header. */
  isActions?: boolean;
  /** Lets a column of long text wrap onto more lines instead of widening the table. */
  isWrapping?: boolean;
}

const WRAPPING_CELL = "min-w-48 max-w-80 whitespace-normal";

/** Where the list lives and its current URL parameters, so a sortable header can link to the new order. */
export interface DataTableSorting {
  basePath: string;
  /** The current `sort` value, for example `-createdAt`. */
  sort: string;
  /** The other current parameters (filters), kept when the order changes. */
  params: Record<string, string | undefined>;
}

interface DataTableProps<TRow> {
  columns: readonly DataTableColumn<TRow>[];
  rows: readonly TRow[];
  /** Accessible name of the table. */
  label: string;
  getRowId: (row: TRow) => string;
  sorting?: DataTableSorting;
  /** Marks rows that need attention, such as overdue work. The cells must also say why in text. */
  isRowHighlighted?: (row: TRow) => boolean;
}

function SortableHeader({
  header,
  sortKey,
  sorting,
}: {
  header: string;
  sortKey: string;
  sorting: DataTableSorting;
}) {
  const isAscending = sorting.sort === sortKey;
  const isDescending = sorting.sort === `-${sortKey}`;
  // A click sorts ascending first, then flips. The page goes back to 1, because the order changed.
  const next = isAscending ? `-${sortKey}` : sortKey;
  let Icon = ArrowUpDownIcon;
  if (isAscending) {
    Icon = ArrowUpIcon;
  } else if (isDescending) {
    Icon = ArrowDownIcon;
  }
  return (
    <Link
      href={buildHref(sorting.basePath, { ...sorting.params, sort: next, page: undefined })}
      className={cn(
        "-mx-1.5 inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 transition-colors hover:bg-white/10 hover:text-white",
        (isAscending || isDescending) && "text-gold",
      )}
    >
      {header}
      <Icon
        className={cn("size-3.5", !isAscending && !isDescending && "opacity-50")}
        aria-hidden="true"
      />
      <span className="sr-only">, sort {next.startsWith("-") ? "descending" : "ascending"}</span>
    </Link>
  );
}

function HeaderContent<TRow>({
  column,
  sorting,
}: {
  column: DataTableColumn<TRow>;
  sorting: DataTableSorting | undefined;
}) {
  if (column.isActions) {
    return <span className="sr-only">{column.header}</span>;
  }
  if (column.sortKey && sorting) {
    return <SortableHeader header={column.header} sortKey={column.sortKey} sorting={sorting} />;
  }
  return column.header;
}

/**
 * The portal's list table, built from shadcn Table. Paging, filters and sorting happen on the
 * server (the page reads them from the URL); a sortable header is a link to the new order.
 */
export function DataTable<TRow>({
  columns,
  rows,
  label,
  getRowId,
  sorting,
  isRowHighlighted,
}: DataTableProps<TRow>) {
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(new Set());
  const visibleColumns = columns.filter((column) => !hiddenIds.has(column.id));

  const toggle = (id: string, isVisible: boolean) => {
    const next = new Set(hiddenIds);
    if (isVisible) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setHiddenIds(next);
  };

  const ariaSort = (sortKey: string | undefined) => {
    if (!sortKey || !sorting) {
      return undefined;
    }
    if (sorting.sort === sortKey) {
      return "ascending";
    }
    return sorting.sort === `-${sortKey}` ? "descending" : "none";
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <Columns3Icon aria-hidden="true" />
              Columns
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {columns
              .filter((column) => !column.isActions)
              .map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={!hiddenIds.has(column.id)}
                  onCheckedChange={(isVisible) => {
                    toggle(column.id, isVisible);
                  }}
                >
                  {column.header}
                </DropdownMenuCheckboxItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-xs">
        <Table aria-label={label}>
          <TableHeader className="bg-navy [&_tr]:border-navy [&_tr]:hover:bg-navy">
            <TableRow>
              {visibleColumns.map((column) => (
                <TableHead
                  key={column.id}
                  scope="col"
                  aria-sort={ariaSort(column.sortKey)}
                  className={cn(
                    "h-11 px-3 text-xs font-semibold tracking-wide text-white/80 uppercase",
                    column.isWrapping && WRAPPING_CELL,
                  )}
                >
                  <HeaderContent column={column} sorting={sorting} />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={getRowId(row)}
                className={isRowHighlighted?.(row) ? "bg-destructive/5" : undefined}
              >
                {visibleColumns.map((column) => (
                  <TableCell
                    key={column.id}
                    className={cn("px-3 py-3", column.isWrapping && WRAPPING_CELL)}
                  >
                    {column.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
