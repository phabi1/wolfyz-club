import {
  AfterViewInit,
  Component,
  TemplateRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Dispatcher } from '@ngrx/signals/events';
import { filter, finalize, switchMap } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { eventEventInfoEvents, eventEventInfoStore } from '../../../../stores/event/events/info';
import { eventEventDetailsEvents } from '../../../../stores/event/events/details';
import { CheckoutService } from '../../../../services/event/checkout.service';
import { ConfirmDialogService } from '../../../../services/ui/confirm-dialog.service';
import { AmountPipe } from '../../../../pipes/amount-pipe';
import type { ParticipantField } from '../../../../models/event/participant-field';
import { DetailItem } from '../../../../components/ui/details/detail-item';
import { Details } from '../../../../components/ui/details/details';
import { NotProvidedPipe } from '../../../../pipes/not-provided-pipe';

@Component({
  selector: 'app-pages-event-events-info',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatSnackBarModule,
    Details,
    DetailItem,
    NotProvidedPipe,
    AmountPipe,
  ],
  providers: [eventEventInfoStore],
  templateUrl: './info.html',
  styleUrl: './info.css',
})
export class Info implements AfterViewInit {
  private dialog = inject(MatDialog);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private readonly dispatcher = inject(Dispatcher);
  private readonly checkoutService = inject(CheckoutService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly snackBar = inject(MatSnackBar);
  public readonly store = inject(eventEventInfoStore);
  /** A "mark as paid" request is running. */
  public readonly markingAsPaid = signal(false);
  /** Payment still expected: the registration can be marked as paid. */
  public readonly canMarkAsPaid = computed(() => {
    const checkout = this.store.item()?.checkout;
    return !!checkout?.id && checkout.status === 'pending' && (checkout.amount ?? 0) > 0;
  });
  public readonly dialogTpl = viewChild<TemplateRef<unknown>>('dialogTpl');
  public readonly availableFields = computed(() => {
    const participant = this.store.item();
    const fields = this.store.fields();
    const ticketId = participant?.ticket?.id;

    if (ticketId === undefined || ticketId === null) {
      return [];
    }

    const ticketIdAsString = String(ticketId);
    return fields
      .filter((field) => field.tickets.includes(ticketIdAsString))
      .sort((a, b) => a.weight - b.weight);
  });

  public fieldValue(field: ParticipantField): string {
    const fields = this.store.item()?.fields;
    if (!fields) {
      return '';
    }

    const rawValue = fields[String(field.id)];
    if (rawValue === null || rawValue === undefined || rawValue === '') {
      return '';
    }

    if (Array.isArray(rawValue)) {
      return rawValue.join(', ');
    }

    if (typeof rawValue === 'object') {
      return JSON.stringify(rawValue);
    }

    return String(rawValue);
  }

  /**
   * The payment of the registration arrived outside of HelloAsso (check,
   * bank transfer). It covers every participant of the registration.
   */
  public markAsPaid(): void {
    const participant = this.store.item();
    const checkoutId = participant?.checkout?.id;
    const eventId = Number(this.route.parent?.snapshot.params['eventId']);
    const participantId = Number(this.route.snapshot.params['participantId']);
    if (!checkoutId || !eventId || this.markingAsPaid()) {
      return;
    }

    const payer = [participant.payer?.firstname, participant.payer?.lastname]
      .filter(Boolean)
      .join(' ');
    this.confirmDialog
      .confirm({
        title: $localize`:@@event.checkout.markAsPaid.title:Mark as paid`,
        message: $localize`:@@event.checkout.markAsPaid.message:Mark the registration EVT-${checkoutId}:reference: of ${payer}:payer: as paid? Every participant of this registration is concerned.`,
        confirmLabel: $localize`:@@event.checkout.markAsPaid.confirm:Mark as paid`,
        cancelLabel: $localize`:@@common.button.cancel:Cancel`,
      })
      .pipe(
        filter((confirmed) => confirmed),
        switchMap(() => {
          this.markingAsPaid.set(true);
          return this.checkoutService
            .markAsPaid(eventId, checkoutId)
            .pipe(finalize(() => this.markingAsPaid.set(false)));
        }),
      )
      .subscribe({
        next: () => {
          this.snackBar.open(
            $localize`:@@event.checkout.markAsPaid.done:The registration is marked as paid.`,
            $localize`:@@common.button.close:Close`,
            { duration: 5000 },
          );
          this.dispatcher.dispatch(eventEventInfoEvents.load({ eventId, participantId }));
          this.dispatcher.dispatch(eventEventDetailsEvents.loadParticipants());
        },
        error: () => {
          this.snackBar.open(
            $localize`:@@event.checkout.markAsPaid.failed:The registration could not be marked as paid.`,
            $localize`:@@common.button.close:Close`,
            { duration: 5000 },
          );
        },
      });
  }

  ngAfterViewInit(): void {
    const dialogTpl = this.dialogTpl();
    if (dialogTpl) {
      this.dialog
        // The width is set here: the content must not be wider than the
        // dialog (80vw at most by default), or it scrolls horizontally.
        .open(dialogTpl, { width: '40rem', maxWidth: '95vw' })
        .afterClosed()
        .subscribe(() => {
          this.router.navigate(['../..'], { relativeTo: this.route });
        });
    }
  }
}
