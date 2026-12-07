import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs';
import { ParticipantStatusBadge } from '../../../../../components/event/status-badge/participant-status-badge';
import { CheckoutService } from '../../../../../services/event/checkout.service';
import type { EventParticipant } from '../../../../../stores/event/events/info';

export type CancelParticipantsDialogData = {
  eventId: number;
  checkoutId: number;
  /** Every participant of the registration. */
  participants: EventParticipant[];
  /** The participant opened: selected by default. */
  participantId: number;
};

/**
 * Cancels participants of a registration: they no longer take a place. The
 * registration is cancelled too when none is left. Closes with true once
 * cancelled.
 */
@Component({
  selector: 'app-pages-event-events-info-cancel-dialog',
  imports: [MatDialogModule, MatButtonModule, MatCheckboxModule, ParticipantStatusBadge],
  templateUrl: './cancel-dialog.html',
  styleUrl: './cancel-dialog.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CancelParticipantsDialog {
  private readonly dialogRef = inject(MatDialogRef<CancelParticipantsDialog, boolean>);
  private readonly checkoutService = inject(CheckoutService);
  protected readonly data = inject<CancelParticipantsDialogData>(MAT_DIALOG_DATA);

  protected readonly cancellable = this.data.participants.filter((p) => p.status !== 'cancelled');
  protected readonly selectedIds = signal<number[]>(
    this.cancellable.some((p) => p.id === this.data.participantId) ? [this.data.participantId] : [],
  );
  /** No participant of the registration is left once the selected ones are cancelled. */
  protected readonly wholeRegistration = computed(
    () => this.cancellable.length > 0 && this.cancellable.every((p) => this.selectedIds().includes(p.id)),
  );
  protected readonly cancelling = signal(false);
  protected readonly failed = signal(false);

  protected isSelected(id: number): boolean {
    return this.selectedIds().includes(id);
  }

  protected toggle(id: number, selected: boolean): void {
    this.selectedIds.update((ids) => (selected ? [...ids.filter((i) => i !== id), id] : ids.filter((i) => i !== id)));
  }

  protected name(participant: EventParticipant): string {
    return [participant.firstname, participant.lastname].filter(Boolean).join(' ');
  }

  protected confirm(): void {
    const ids = this.selectedIds();
    if (ids.length === 0 || this.cancelling()) {
      return;
    }
    this.cancelling.set(true);
    this.failed.set(false);
    this.dialogRef.disableClose = true;
    this.checkoutService
      .cancelParticipants(this.data.eventId, this.data.checkoutId, ids)
      .pipe(
        finalize(() => {
          this.cancelling.set(false);
          this.dialogRef.disableClose = false;
        }),
      )
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: () => this.failed.set(true),
      });
  }
}
