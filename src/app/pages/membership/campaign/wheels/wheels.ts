import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Dispatcher } from '@ngrx/signals/events';
import { firstValueFrom } from 'rxjs';
import { WheelBadge } from '../../../../components/membership/wheel/badge/badge';
import { Page } from '../../../../components/ui/page/page';
import type { Wheel } from '../../../../models/membership/wheel';
import { AuthService } from '../../../../services/auth.service';
import { ConfirmDialogService } from '../../../../services/ui/confirm-dialog.service';
import {
  membershipWheelProgress,
  membershipWheelProgressEvents,
  type WheelProgressCurrent,
  type WheelProgressGroup,
  type WheelProgressRow,
} from '../../../../stores/membership/wheels/progress';
import { apiErrorMessage } from '../../../../utils/api-error';

@Component({
  selector: 'app-pages-membership-campaign-wheels',
  imports: [
    Page,
    WheelBadge,
    MatButtonModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  providers: [membershipWheelProgress],
  templateUrl: './wheels.html',
  styleUrl: './wheels.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Wheels {
  readonly store = inject(membershipWheelProgress);
  private readonly dispatcher = inject(Dispatcher);
  private readonly confirmDialog = inject(ConfirmDialogService);
  readonly canEdit = inject(AuthService).hasPermission('membership.campaign.edit');

  readonly errorMessage = computed(() => {
    const error = this.store.error();
    return error ? apiErrorMessage(error) : null;
  });

  readonly doneTitle = $localize`:@@membership.wheels.done:Path completed`;

  memberName(row: WheelProgressRow): string {
    return `${row.member.lastname} ${row.member.firstname}`.trim();
  }

  currentLabel(current: WheelProgressCurrent): string {
    const date = current.assignment.assigned_at;
    if (!date) {
      return current.wheel.title;
    }
    const formatted = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(
      new Date(date * 1000),
    );
    return `${current.wheel.title} (${formatted})`;
  }

  isSelected(row: WheelProgressRow, wheel: Wheel): boolean {
    return this.store.selection()[row.member.member_id] === wheel.id;
  }

  /** Selected for another wheel (other branch): one wheel per member and per save */
  isSelectedElsewhere(row: WheelProgressRow, wheel: Wheel): boolean {
    const selected = this.store.selection()[row.member.member_id];
    return selected !== undefined && selected !== wheel.id;
  }

  groupSelectedCount(group: WheelProgressGroup): number {
    const wheel = group.wheel;
    if (!wheel) {
      return 0;
    }
    return group.rows.filter((row) => this.isSelected(row, wheel)).length;
  }

  toggle(row: WheelProgressRow, wheel: Wheel): void {
    this.dispatcher.dispatch(
      membershipWheelProgressEvents.toggle({ memberId: row.member.member_id, wheelId: wheel.id }),
    );
  }

  toggleGroup(group: WheelProgressGroup): void {
    const wheel = group.wheel;
    if (!wheel) {
      return;
    }
    if (this.groupSelectedCount(group)) {
      this.dispatcher.dispatch(membershipWheelProgressEvents.unselectAll({ wheelId: wheel.id }));
    } else {
      this.dispatcher.dispatch(
        membershipWheelProgressEvents.selectAll({
          wheelId: wheel.id,
          memberIds: group.rows.map((row) => row.member.member_id),
        }),
      );
    }
  }

  onDateChange(date: Date | null): void {
    if (date) {
      this.dispatcher.dispatch(membershipWheelProgressEvents.setDate({ date }));
    }
  }

  onSearch(search: string): void {
    this.dispatcher.dispatch(membershipWheelProgressEvents.setSearch({ search }));
  }

  save(): void {
    this.dispatcher.dispatch(membershipWheelProgressEvents.save());
  }

  async undo(row: WheelProgressRow, current: WheelProgressCurrent): Promise<void> {
    const confirmed = await firstValueFrom(
      this.confirmDialog.confirm({
        title: $localize`:@@membership.wheels.undo.title:Cancel the wheel`,
        message: $localize`:@@membership.wheels.undo.message:Remove the wheel ${current.wheel.title}:wheel: from ${this.memberName(row)}:member:?`,
        confirmLabel: $localize`:@@membership.wheels.undo.confirm:Remove`,
        confirmColor: 'warn',
      }),
    );
    if (!confirmed) {
      return;
    }
    this.dispatcher.dispatch(
      membershipWheelProgressEvents.undo({
        memberId: row.member.member_id,
        assignmentId: current.assignment.id,
      }),
    );
  }
}
