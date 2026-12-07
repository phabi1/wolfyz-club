import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Badge, BadgeTone } from '../../../../badge/badge';
import { Cell } from '../../../cell';

/** Colour and label of a badge, by value. */
export type BadgeMapping = Record<string, { color: BadgeTone; label: string }>;

/**
 * A value as a coloured badge. Column:
 * `cell: { type: 'badge', options: { mapping: { paid: { color: 'success', label: 'Paid' } } } }`.
 * A value missing from the mapping shows as a neutral badge.
 */
@Component({
  selector: 'app-ui-datagrid-table-cell-badge',
  imports: [Badge],
  template: `
    @if (badge(); as badge) {
      <app-ui-badge [label]="badge.label" [tone]="badge.color"></app-ui-badge>
    } @else {
      <span class="text-slate-400">—</span>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeCell extends Cell<string | number | null> {
  readonly mapping = input<BadgeMapping>({});

  readonly badge = computed(() => {
    const value = this.value();
    if (value === null || value === undefined || value === '') {
      return null;
    }
    return this.mapping()[String(value)] ?? { color: 'neutral' as BadgeTone, label: String(value) };
  });
}
