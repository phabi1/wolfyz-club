import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltip } from '@angular/material/tooltip';
import { Dispatcher } from '@ngrx/signals/events';
import { firstValueFrom } from 'rxjs';
import { WheelBadge } from '../../../../components/membership/wheel/badge/badge';
import { Header } from '../../../../components/ui/page/header/header';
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
    Header,
    WheelBadge,
    MatButtonModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTooltip,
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
  readonly selectAllLabel = $localize`:@@membership.wheels.selectAll:Select all`;
  readonly unselectAllLabel = $localize`:@@membership.wheels.unselectAll:Unselect all`;

  /** The line of columns: 4 visible at most, the others reached by scrolling */
  private readonly columns = viewChild<ElementRef<HTMLElement>>('columns');
  /** Indexes of the groups whose column is visible */
  readonly visible = signal<number[]>([]);
  readonly canScrollBack = signal(false);
  readonly canScrollForward = signal(false);

  constructor() {
    // Columns shown after a load, a search, a resize of the window...
    afterRenderEffect(() => {
      this.store.groups();
      this.updateNavigation();
    });
    const onResize = () => this.updateNavigation();
    window.addEventListener('resize', onResize);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('resize', onResize));
  }

  /** Which columns are visible and whether there are some hidden on each side */
  updateNavigation(): void {
    const container = this.columns()?.nativeElement;
    if (!container) {
      this.visible.set([]);
      this.canScrollBack.set(false);
      this.canScrollForward.set(false);
      return;
    }
    const bounds = container.getBoundingClientRect();
    const visible: number[] = [];
    Array.from(container.children).forEach((child, index) => {
      const rect = child.getBoundingClientRect();
      // Mostly in view (the scroll snaps to the columns)
      if (rect.left >= bounds.left - rect.width / 2 && rect.right <= bounds.right + rect.width / 2) {
        visible.push(index);
      }
    });
    this.visible.set(visible);
    this.canScrollBack.set(container.scrollLeft > 1);
    this.canScrollForward.set(
      container.scrollLeft + container.clientWidth < container.scrollWidth - 1,
    );
  }

  /** Shows the previous or the next columns, a screen at a time */
  scrollColumns(direction: -1 | 1): void {
    const container = this.columns()?.nativeElement;
    container?.scrollBy({ left: direction * container.clientWidth, behavior: 'smooth' });
  }

  showGroup(index: number): void {
    const column = this.columns()?.nativeElement.children.item(index);
    column?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
  }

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
