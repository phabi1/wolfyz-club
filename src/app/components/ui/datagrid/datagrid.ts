import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import type { DatagridAction, DatagridBulkAction } from './action';
import { BulkActions } from './bulk-actions/bulk-actions';
import type { DatagridColumn } from './column';
import { Filters } from './filters/filters';
import { Pagination } from './pagination/pagination';
import { EMPTY_SELECTION, SelectedRows } from './selected-rows';
import { Table } from './table/table';
import { Tabs, type DatagridTabs } from './tabs/tabs';

/** Below this width the rows are shown as cards. */
export const DATAGRID_COMPACT_QUERY = '(max-width: 599.98px)';

@Component({
  selector: 'app-ui-datagrid',
  imports: [Table, Pagination, Filters, BulkActions, Tabs],
  templateUrl: './datagrid.html',
  styleUrls: ['./datagrid.css'],
})
export class Datagrid {
  columns = input.required<DatagridColumn[]>();
  rows = input.required<unknown[]>();
  total = input.required<number>();
  rowActions = input<DatagridAction<any>[]>([]);
  bulkActions = input<DatagridBulkAction[]>([]);
  fetching = input<boolean>(false);
  paginable = input<boolean>(true);
  currentPage = input<number>(1);
  pageSize = input<number>(10);
  quickSearch = input<boolean>(false);
  search = input('');
  filters = input<any>({});
  /** Tabs above the grid, setting one of the filters. */
  tabs = input<DatagridTabs | null>(null);

  rowClick = output<{ row: any }>();
  paginationChange = output<{ page: number; size: number }>();
  searchChange = output<string>();
  filtersChange = output<any>();

  compact = toSignal(
    inject(BreakpointObserver)
      .observe(DATAGRID_COMPACT_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  hasBulkActions = computed(() => this.bulkActions().length > 0);

  selectedRows = signal<SelectedRows>(EMPTY_SELECTION);

  hasSelection = computed(() => {
    const { reverse, ids } = this.selectedRows();
    return this.hasBulkActions() && (reverse ? ids.length < this.total() : ids.length > 0);
  });

  selectAll() {
    this.selectedRows.set({ reverse: true, ids: [] });
  }

  clearSelection() {
    this.selectedRows.set(EMPTY_SELECTION);
  }

  onRowClick(event: { row: any }) {
    this.rowClick.emit({ row: event.row });
  }

  onSearchChange(event: string) {
    this.searchChange.emit(event);
  }

  onFiltersChange(event: any) {
    // A selection of "all the rows" would no longer mean the same rows.
    this.clearSelection();
    this.filtersChange.emit(event);
  }

  onPaginationChange(event: { page: number; size: number }) {
    this.paginationChange.emit({ page: event.page, size: event.size });
  }
}
