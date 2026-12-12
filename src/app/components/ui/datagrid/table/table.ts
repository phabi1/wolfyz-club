import { Component, computed, input, model, output } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTableModule } from '@angular/material/table';
import type { DatagridAction, DatagridBulkAction } from '../action';
import type { DatagridColumn } from '../column';
import { EMPTY_SELECTION, SelectedRows, toggleIds } from '../selected-rows';
import { CellOutlet } from './cell-outlet/cell-outlet';
import { Actions } from './cell/actions/actions';

/** Columns of the card of a row, by place (see DatagridColumn.mobile). */
export function cardLayout(columns: DatagridColumn[]) {
  const shown = columns.filter((column) => column.mobile !== 'hide');
  let title = shown.filter((column) => column.mobile === 'title');
  if (title.length === 0) {
    title = shown.filter((column) => !column.mobile).slice(0, 1);
  }
  return {
    leading: shown.filter((column) => column.mobile === 'leading'),
    title,
    subtitle: shown.filter((column) => column.mobile === 'subtitle'),
    aside: shown.filter((column) => column.mobile === 'aside'),
    fields: shown.filter((column) => !column.mobile && !title.includes(column)),
  };
}

@Component({
  selector: 'app-ui-datagrid-table',
  imports: [MatTableModule, Actions, CellOutlet, MatCheckboxModule],
  templateUrl: './table.html',
  styleUrls: ['./table.css'],
})
export class Table {
  columns = input.required<DatagridColumn[]>();
  rows = input.required<unknown[]>();
  actions = input.required<DatagridAction<any>[]>();
  bulkActions = input.required<DatagridBulkAction[]>();
  /** Rows shown as cards (small screens). */
  compact = input<boolean>(false);
  fetching = input<boolean>(false);
  selection = model<SelectedRows>(EMPTY_SELECTION);

  rowClick = output<{ row: unknown }>();

  hasBulkActions = computed(() => this.bulkActions().length > 0);
  hasActions = computed(() => this.actions().length > 0);
  card = computed(() => cardLayout(this.columns()));

  displayedColumns = computed(() => {
    const columnNames = this.columns().map((column) => column.name);
    if (this.hasBulkActions()) {
      columnNames.unshift('checkbox');
    }
    if (this.hasActions()) {
      columnNames.push('actions');
    }
    return columnNames;
  });

  isCurrentPageAllSelected = computed(() => {
    const rows = this.rows();
    return rows.length > 0 && rows.every((row) => this.isSelected(row));
  });

  isCurrentPageIndeterminate = computed(() => {
    return !this.isCurrentPageAllSelected() && this.rows().some((row) => this.isSelected(row));
  });

  onRowClick(event: Event, row: unknown) {
    event.stopPropagation();
    this.rowClick.emit({ row });
  }

  isSelected(row: any) {
    const { reverse, ids } = this.selection();
    return ids.includes(row.id) !== reverse;
  }

  toggleRow(row: any) {
    const { reverse, ids } = this.selection();
    this.selection.set({ reverse, ids: toggleIds(ids, [row.id]) });
  }

  toggleCurrentPage() {
    const { reverse, ids } = this.selection();
    const select = !this.isCurrentPageAllSelected();
    const pageIds = this.rows().map((row: any) => row.id);
    // In reverse mode the ids are the rows left out of the selection.
    const listed = select !== reverse;
    const rest = ids.filter((id) => !pageIds.includes(id));
    this.selection.set({ reverse, ids: listed ? [...rest, ...pageIds] : rest });
  }
}
