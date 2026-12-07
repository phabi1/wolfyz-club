import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Badge } from '../../ui/badge/badge';
import { checkoutStatus } from '../../../models/event/status';

/** Status of a registration (checkout), as a coloured badge. */
@Component({
  selector: 'app-event-checkout-status-badge',
  imports: [Badge],
  template: `
    @if (info(); as info) {
      <app-ui-badge [label]="info.label" [tone]="info.color"></app-ui-badge>
    } @else {
      <span class="text-slate-400">—</span>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutStatusBadge {
  readonly status = input<string | null | undefined>();
  readonly info = computed(() => checkoutStatus(this.status()));
}
