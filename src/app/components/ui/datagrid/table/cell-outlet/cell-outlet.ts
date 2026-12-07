import { NgComponentOutlet } from '@angular/common';
import { Component, computed, effect, inject, input, signal, Type } from '@angular/core';
import { DATAGRID_CELLS } from '../../provider';
import { Cell } from '../../cell';

@Component({
  selector: 'app-ui-datagrid-table-cell-outlet',
  imports: [NgComponentOutlet],
  templateUrl: './cell-outlet.html',
  styleUrl: './cell-outlet.css',
})
export class CellOutlet {
  cells = inject(DATAGRID_CELLS);
  row = input.required<any>();
  column = input.required<any>();
  /** The last cell component loaded, with its type. */
  private readonly loaded = signal<{ type: string; cmp: Type<Cell> | null } | null>(null);
  /**
   * Shown only once the component of the current type is loaded: the inputs
   * (options) of a type must not reach the component of another one.
   */
  cmp = computed(() => {
    const loaded = this.loaded();
    return loaded && loaded.type === this.cell().type ? loaded.cmp : null;
  });

  value = computed(() => {
    const column = this.column();

    const prop = column.data || column.name;
    const segments = prop.split('.');

    let value = this.row();
    for (const segment of segments) {
      value = value?.[segment];
    }
    return value;
  });

  cell = computed(() => {
    const column = this.column();
    let type = 'text';
    let options = {};

    if (column.cell) {
      if (typeof column.cell === 'string') {
        type = column.cell;
      } else if (typeof column.cell === 'object' && column.cell.type) {
        type = column.cell.type;
        // Given to the cell as inputs (e.g. the mapping of a badge cell).
        options = column.cell.options ?? {};
      }
    } else if (column.type) {
      type = column.type;
    }
    return { type, options };
  });

  cellInputs = signal<{ value: any; row: any } & Record<string, unknown>>({
    value: null,
    row: null,
  });

  constructor() {
    effect(async () => {
      const { type } = this.cell();
      const fn = this.cells[type];
      const cmp = fn ? await fn() : null;
      // A slower load of a previous type must not replace the current one.
      if (this.cell().type === type) {
        this.loaded.set({ type, cmp });
      }
    });

    effect(() => {
      const { options } = this.cell();
      this.cellInputs.set({ value: this.value(), row: this.row(), ...options });
    });
  }
}
