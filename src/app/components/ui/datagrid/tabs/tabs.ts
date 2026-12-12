import { Component, computed, input, output } from '@angular/core';

export type DatagridTab = {
  label: string;
  /** Value of the filter; '' shows every row. */
  value: string;
  /** Rows with this value; hidden while unknown. */
  count?: number | null;
};

/** Tabs above the grid, each one setting the same filter to its value. */
export type DatagridTabs = {
  filter: string;
  items: DatagridTab[];
};

@Component({
  selector: 'app-ui-datagrid-tabs',
  templateUrl: './tabs.html',
  styleUrl: './tabs.css',
})
export class Tabs {
  tabs = input.required<DatagridTabs>();
  filters = input<Record<string, any>>({});
  filtersChange = output<Record<string, any>>();

  active = computed(() => {
    const value = this.filters()?.[this.tabs().filter];
    return value === undefined || value === null ? '' : String(value);
  });

  select(tab: DatagridTab) {
    if (tab.value === this.active()) {
      return;
    }
    this.filtersChange.emit({ ...this.filters(), [this.tabs().filter]: tab.value });
  }
}
