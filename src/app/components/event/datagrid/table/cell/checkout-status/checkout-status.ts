import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Cell } from '../../../../../ui/datagrid/cell';
import { CheckoutStatusBadge } from '../../../../status-badge/checkout-status-badge';

@Component({
  selector: 'app-event-datagrid-cell-checkout-status',
  imports: [CheckoutStatusBadge],
  template: `<app-event-checkout-status-badge [status]="value()"></app-event-checkout-status-badge>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutStatus extends Cell<string> {}
