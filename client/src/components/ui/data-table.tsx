// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { useRef, useState, type ReactNode } from 'react';
import { useReactTable, getCoreRowModel, getSortedRowModel, flexRender, type ColumnDef, type SortingState } from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { EmptyState } from './lekka';

export function DataTable<T>({ data, columns, caption = 'Client data', onRowClick, emptyAction }: {
  data: T[]; columns: ColumnDef<T, unknown>[]; caption?: string;
  onRowClick?: (row: T) => void; emptyAction?: ReactNode;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const table = useReactTable({ data, columns, state: { sorting }, onSortingChange: setSorting, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel() });
  const ref = useRef<HTMLDivElement>(null);
  const { rows } = table.getRowModel();
  const virtual = useVirtualizer({ count: rows.length, getScrollElement: () => ref.current, estimateSize: () => 44, overscan: 10, enabled: rows.length > 200 });
  if (!data.length) return <EmptyState title="No items in this view" description="Try a different search or clear your filters to see more results." action={emptyAction} />;
  const visible = rows.length > 200 ? virtual.getVirtualItems().map(v => ({ row: rows[v.index], v })) : rows.map(row => ({ row, v: null }));
  const numeric = (id: string) => /paise|amount|total|hits|count|rows|difference/i.test(id);
  return <div className={`data-table-scroll ${rows.length > 200 ? 'virtual-table' : ''}`} ref={ref} tabIndex={rows.length > 200 ? 0 : undefined} aria-label={rows.length > 200 ? `${caption}, ${rows.length} rows; use arrow keys or Page Up and Page Down to scroll` : undefined}>
    <table className="data-table" aria-rowcount={rows.length > 200 ? rows.length + 1 : undefined}>
      <caption className="sr-only">{caption}</caption>
      <thead>{table.getHeaderGroups().map(group => <tr key={group.id} aria-rowindex={rows.length > 200 ? 1 : undefined}>{group.headers.map(header => {
        const label = header.column.columnDef.header;
        return <th key={header.id} scope="col" aria-sort={header.column.getIsSorted() === 'asc' ? 'ascending' : header.column.getIsSorted() === 'desc' ? 'descending' : undefined} style={{ width: header.getSize(), textAlign: numeric(header.column.id) ? 'right' : undefined }}>
          {header.isPlaceholder ? null : !label ? <span className="sr-only">Actions</span> : header.column.getCanSort() ? <button className="sort-header" style={{ marginLeft: numeric(header.column.id) ? 'auto' : undefined }} onClick={header.column.getToggleSortingHandler()}>
            {flexRender(label, header.getContext())}
            {header.column.getIsSorted() === 'asc' ? <ArrowUp size={12} /> : header.column.getIsSorted() === 'desc' ? <ArrowDown size={12} /> : <ChevronsUpDown size={12} />}
          </button> : flexRender(label, header.getContext())}
        </th>;
      })}</tr>)}</thead>
      <tbody>
        {rows.length > 200 && visible[0]?.v && <tr aria-hidden="true"><td colSpan={columns.length} style={{ height: visible[0].v.start, padding: 0 }} /></tr>}
        {visible.map(({ row }) => <tr key={row.id} aria-rowindex={rows.length > 200 ? row.index + 2 : undefined} className={onRowClick ? 'clickable' : ''} tabIndex={onRowClick ? 0 : undefined} onClick={() => onRowClick?.(row.original)} onKeyDown={event => { if (onRowClick && event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onRowClick(row.original); } }}>
          {row.getVisibleCells().map(cell => <td key={cell.id} style={{ textAlign: numeric(cell.column.id) ? 'right' : undefined }}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
        </tr>)}
        {rows.length > 200 && visible.at(-1)?.v && <tr aria-hidden="true"><td colSpan={columns.length} style={{ height: virtual.getTotalSize() - (visible.at(-1)?.v?.end ?? 0), padding: 0 }} /></tr>}
      </tbody>
    </table>
  </div>;
}
