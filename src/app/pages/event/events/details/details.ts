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
import { CHECKOUT_STATUSES, PARTICIPANT_STATUSES } from '../../../../models/event/status';

@Component({
  selector: 'app-details',
  imports: [Page, UiDetails, DetailItem, DatePipe, Datagrid, NotProvidedPipe, RouterOutlet, RouterLink, MatButtonModule],
  providers: [eventEventDetailsStore],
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
      label: $localize`:@@common.button.edit:Edit`,
      handler: () => {
        this.router.navigate(['configure'], { relativeTo: this.route });
      },
    },
    {
      label: $localize`:@@common.button.copy:Copy`,
      handler: () => {
        this.router.navigate(['copy'], { relativeTo: this.route });
      },
    },
  ];

  public participantColums: DatagridColumn[] = [
    {
      header: $localize`:@@event.participant.firstname:First name`,
      mobile: 'title',
      name: 'firstname',
    },
    {
      header: $localize`:@@event.participant.lastname:Last name`,
      mobile: 'title',
      name: 'lastname',
    },
    {
      header: $localize`:@@event.participant.ticket:Ticket`,
      mobile: 'subtitle',
      name: 'ticket',
      data: 'ticket.title',
    },
    {
      header: $localize`:@@event.details.participantStatus:Participant`,
      mobile: 'aside',
      name: 'status',
      data: 'status',
      cell: { type: 'badge', options: { mapping: PARTICIPANT_STATUSES } },
    },
    {
      header: $localize`:@@event.details.checkoutStatus:Registration`,
      mobile: 'aside',
      name: 'checkout_status',
      data: 'checkout.status',
      cell: { type: 'badge', options: { mapping: CHECKOUT_STATUSES } },
    },
    {
      header: $localize`:@@event.participant.registeredAt:Registered at`,
      name: 'registered_at',
      data: 'checkout.created_at',
    },
  ];

  public onRowClick(event: any): void {
    console.log(event);
    this.router.navigate(['participant', event.row.id], { relativeTo: this.route });
  }
}
