import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import type { AttendanceMember } from '../../../../models/membership/attendance';

/** The members of a lesson with their presence: Present / Absent toggles, or read only */
@Component({
  selector: 'app-membership-attendance-members',
  imports: [MatIconModule],
  templateUrl: './members.html',
  styleUrl: './members.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttendanceMembers {
  readonly members = input.required<AttendanceMember[]>();
  /** Toggles instead of the status */
  readonly editable = input(false);
  readonly disabled = input(false);

  readonly toggled = output<{ member: AttendanceMember; present: boolean }>();

  memberName(member: AttendanceMember): string {
    return `${member.lastname} ${member.firstname}`.trim();
  }
}
