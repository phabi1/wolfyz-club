import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Badge } from '../../ui/badge/badge';
import { participantStatus } from '../../../models/event/status';

/** Status of a participant of an event, as a coloured badge. */
@Component({
  selector: 'app-event-participant-status-badge',
  imports: [Badge],
  template: `<app-ui-badge [label]="info().label" [tone]="info().color"></app-ui-badge>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ParticipantStatusBadge {
  readonly status = input<string | null | undefined>();
  readonly info = computed(() => participantStatus(this.status()));
}
