import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import type { DatagridBulkAction } from '../action';
import { SelectedRows } from '../selected-rows';

@Component({
  selector: 'app-ui-datagrid-bulk-actions',
  imports: [MatButtonModule],
  templateUrl: './bulk-actions.html',
  styleUrls: ['./bulk-actions.css'],
})
export class BulkActions {
  selectedRows = input.required<SelectedRows>();
  total = input.required<number>();
  actions = input<DatagridBulkAction[]>([]);

  selectAll = output<void>();
  clear = output<void>();

  selection = computed(() => {
    if (this.selectedRows().reverse) {
      return this.total() - this.selectedRows().ids.length;
    }
    return this.selectedRows().ids.length;
  });

  /** Every row of every page is selected. */
  allSelected = computed(() => this.selection() >= this.total());

  applyAction(action: DatagridBulkAction) {
    if (action) {
      action.handler(this.selectedRows());
    }
  }
}
