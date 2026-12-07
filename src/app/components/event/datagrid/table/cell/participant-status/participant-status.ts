import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Cell } from '../../../../../ui/datagrid/cell';
import { ParticipantStatusBadge } from '../../../../status-badge/participant-status-badge';

@Component({
  selector: 'app-event-datagrid-cell-participant-status',
  imports: [ParticipantStatusBadge],
  template: `<app-event-participant-status-badge [status]="value()"></app-event-participant-status-badge>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ParticipantStatus extends Cell<string> {}
