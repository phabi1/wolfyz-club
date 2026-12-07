import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { WheelBadge } from '../../../../wheel/badge/badge';
import type { WheelAssignment } from '../../../../../../models/membership/wheel-assignment';

@Component({
  selector: 'app-membership-subscription-details-wheels-section',
  imports: [WheelBadge],
  templateUrl: './wheels.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WheelsSection {
  assignments = input.required<WheelAssignment[]>();
  loading = input<boolean>(false);

  label(assignment: WheelAssignment): string {
    const title = assignment.wheel?.title ?? '';
    if (!assignment.assigned_at) {
      return title;
    }
    const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(
      new Date(assignment.assigned_at * 1000),
    );
    return `${title} (${date})`;
  }
}
