import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { DetailItem } from '../../../../components/ui/details/detail-item';
import { Details as UiDetails } from '../../../../components/ui/details/details';
import { PageAction } from '../../../../components/ui/page/action';
import { Page } from '../../../../components/ui/page/page';
import { DatePipe } from '../../../../pipes/date-pipe';
import { eventEventDetailsStore } from '../../../../stores/event/events/details';
import { DatagridColumn } from '../../../../components/ui/datagrid/column';
import { Datagrid } from '../../../../components/ui/datagrid/datagrid';
import { NotProvidedPipe } from '../../../../pipes/not-provided-pipe';
import { eventTypeLabel } from '../../../../models/event/event';
import { ParticipantService } from '../../../../services/event/participant.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideDatagrid } from '../../../../components/ui/datagrid/provider';

@Component({
  selector: 'app-details',
  imports: [Page, UiDetails, DetailItem, DatePipe, Datagrid, NotProvidedPipe, RouterOutlet, RouterLink, MatButtonModule],
  providers: [
    eventEventDetailsStore,
    provideDatagrid({
      'participant-status': () =>
        import(
          '../../../../components/event/datagrid/table/cell/participant-status/participant-status'
        ).then((m) => m.ParticipantStatus),
      'checkout-status': () =>
        import('../../../../components/event/datagrid/table/cell/checkout-status/checkout-status').then(
          (m) => m.CheckoutStatus,
        ),
    }),
  ],
  templateUrl: './details.html',
  styleUrl: './details.css',
})
export class Details {
  public readonly store = inject(eventEventDetailsStore);
  public readonly router = inject(Router);
  public readonly route = inject(ActivatedRoute);
  public readonly eventTypeLabel = eventTypeLabel;
  private readonly participantService = inject(ParticipantService);
  private readonly snackBar = inject(MatSnackBar);
  /** Attendance list: only for a camp (stage), ticked every day. */
  public readonly hasAttendanceList = computed(() => this.store.item().event_type === 'camp');
  public readonly downloading = signal(false);

  public downloadAttendanceList(): void {
    if (this.downloading()) {
      return;
    }
    this.downloading.set(true);
    this.participantService.downloadAttendanceList(this.store.item().id).subscribe({
      next: () => this.downloading.set(false),
      error: () => {
        this.downloading.set(false);
        this.snackBar.open(
          $localize`:@@event.details.attendanceList.failed:The attendance list could not be downloaded.`,
          $localize`:@@common.button.close:Close`,
          { duration: 5000 },
        );
      },
    });
  }
  public readonly pageActions: PageAction[] = [
    {
      label: 'Edit',
      handler: () => {
        this.router.navigate(['configure'], { relativeTo: this.route });
      },
    },
    {
      label: 'Copy',
      handler: () => {
        this.router.navigate(['copy'], { relativeTo: this.route });
      },
    },
  ];

  public participantColums: DatagridColumn[] = [
    {
      header: 'Firstname',
      name: 'firstname',
    },
    {
      header: 'Lastname',
      name: 'lastname',
    },
    {
      header: 'Ticket',
      name: 'ticket',
      data: 'ticket.title',
    },
    {
      header: $localize`:@@event.details.participantStatus:Participant`,
      name: 'status',
      data: 'status',
      cell: 'participant-status',
    },
    {
      header: $localize`:@@event.details.checkoutStatus:Registration`,
      name: 'checkout_status',
      data: 'checkout.status',
      cell: 'checkout-status',
    },
    {
      header: 'Registered At',
      name: 'registered_at',
      data: 'checkout.created_at',
    },
  ];

  public onRowClick(event: any): void {
    console.log(event);
    this.router.navigate(['participant', event.row.id], { relativeTo: this.route });
  }
}
