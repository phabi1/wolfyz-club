import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  LOCALE_ID,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { DatagridColumn } from '../column';
import { Text } from './filter/text/text';
import { Select } from './filter/select/select';
import { DateFilter } from './filter/date/date';
import { NumberFilter } from './filter/number/number';
import { filterChips } from './chips';

type FilterRow = {
  row?: number;
};

type TextFilter = {
  type: 'text';
  options: {};
} & FilterRow;

type SelectFilter = {
  type: 'select';
  options: { values: { label: string; value: any }[] };
} & FilterRow;

type DateFilterConfig = {
  type: 'date';
  options: {};
} & FilterRow;

type NumberFilterConfig = {
  type: 'number';
  options: {};
} & FilterRow;

type Filter = TextFilter | SelectFilter | DateFilterConfig | NumberFilterConfig;

type AdvancedFilterItem = {
  name: string;
  label: string;
  type: string;
  options: Record<string, any>;
  row: number;
};

@Component({
  selector: 'app-ui-datagrid-filters',
  imports: [Text, Select, DateFilter, NumberFilter, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule],
  templateUrl: './filters.html',
  styleUrl: './filters.css',
  host: { '(document:keydown)': 'onDocumentKey($event)' },
})
export class Filters {
  columns = input<DatagridColumn[]>([]);
  quickSearch = input<boolean>(false);
  search = input('');
  searchChange = output<string>();
  filters = input<{ [key: string]: any }>({});
  filtersChange = output<{ [key: string]: any }>();
  /** Filter driven by the tabs: left out of the panel and of the chips. */
  excluded = input<string | null>(null);
  showAdvancedFilters = signal(false);

  private readonly locale = inject(LOCALE_ID);
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  advancedFilters = computed<AdvancedFilterItem[]>(() =>
    this.columns()
      .filter((column) => !!column.filterable && column.name !== this.excluded())
      .map((column) => {
        let type = this.determineFilterType(column);
        let options: Record<string, any> = {};
        let row = 1;
        if (column.filterable !== true) {
          const filter = column.filterable as Filter;
          type = filter.type;
          options = filter.options || {};
          row = this.normalizeFilterRow(filter.row);
        }
        return {
          name: column.name,
          label: column.header,
          type,
          options,
          row,
        };
      }),
  );

  advancedFilterRows = computed(() => {
    const grouped = new Map<number, AdvancedFilterItem[]>();

    this.advancedFilters().forEach((filter) => {
      const rowFilters = grouped.get(filter.row) || [];
      rowFilters.push(filter);
      grouped.set(filter.row, rowFilters);
    });

    return Array.from(grouped.entries())
      .sort(([left], [right]) => left - right)
      .map(([row, filters]) => ({ row, filters }));
  });

  hasAdvancedFilters = computed(() => this.advancedFilterRows().length > 0);

  chips = computed(() => filterChips(this.advancedFilters(), this.filters(), this.locale));

  visible = computed(() => this.quickSearch() || this.hasAdvancedFilters());

  clearFilter(name: string) {
    this.onFilterChange(name, '');
  }

  clearFilters() {
    const cleared = { ...this.filters() };
    this.advancedFilters().forEach((filter) => (cleared[filter.name] = ''));
    this.filtersChange.emit(cleared);
  }

  /** "/" puts the cursor in the search field, as in many web apps. */
  onDocumentKey(event: KeyboardEvent) {
    const input = this.searchInput()?.nativeElement;
    if (event.key !== '/' || !input || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) {
      return;
    }
    event.preventDefault();
    input.focus();
  }

  onValueChange(value: string) {
    this.searchChange.emit(value);
  }

  onFilterChange(name: string, value: any) {
    value = value === null || value === undefined ? '' : value;
    const newFilters = { ...this.filters(), [name]: value };
    this.filtersChange.emit(newFilters);
  }

  toggleAdvancedFilters() {
    this.showAdvancedFilters.update((opened) => !opened);
  }

  private determineFilterType(column: DatagridColumn): string {
    if (column.filterable === true) {
      return 'text';
    }
    const filter = column.filterable as Filter;
    return filter.type;
  }

  private normalizeFilterRow(row: number | undefined): number {
    if (typeof row !== 'number' || !Number.isFinite(row)) {
      return 1;
    }

    return Math.max(1, Math.floor(row));
  }
}
