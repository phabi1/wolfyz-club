import { Component, effect, inject, input, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { campaignIdSnapshot } from '../../../../../utils/route';
import { toDate } from '../../../../../utils/date';
import { DashboardService } from '../../../../../services/dashboard/dashboard.service';
import { DASHBOARD_SOURCE_PARAMS } from '../../../../ui/dashboard/widget-registry';
import { ListItem } from '../../../../ui/dashboard/widgets/list/item';
import { List } from '../../../../ui/dashboard/widgets/list/list';
import { Status } from '../../../request/status/status';
import { DatePipe } from '../../../../../pipes/date-pipe';

/** A request as the source (latest-requests) sends it */
type SourceRequest = {
  id: number;
  firstname: string;
  lastname: string;
  status: string;
  /** Timestamp in seconds */
  updated_at: number | null;
};

export type LatestRequest = Omit<SourceRequest, 'updated_at'> & { updated_at: Date | null };

/** The requests of the campaign last changed, most recent first */
@Component({
  selector: 'app-membership-dashboard-widget-last-requests',
  imports: [List, ListItem, Status, RouterLink, DatePipe],
  templateUrl: './last-requests.html',
  styleUrls: ['./last-requests.css'],
})
export class LastRequests {
  private readonly dashboardService = inject(DashboardService);
  private readonly params = inject(DASHBOARD_SOURCE_PARAMS);

  /** Source of the preset (latest-requests) */
  readonly source = input.required<string>();

  /** Campaign of the page (membership/campaign/:campaignId), for the links */
  readonly campaignId = signal(campaignIdSnapshot(inject(ActivatedRoute))).asReadonly();

  items = signal<LatestRequest[]>([]);

  public constructor() {
    effect((onCleanup) => {
      const subscription = this.dashboardService
        .source<{ items: SourceRequest[] }>(this.source(), this.params)
        .subscribe({
          next: ({ data }) => {
            this.items.set(
              data.items.map((item) => ({
                ...item,
                updated_at: item.updated_at ? toDate(item.updated_at) : null,
              })),
            );
          },
          error: () => {
            this.items.set([]);
          },
        });
      onCleanup(() => subscription.unsubscribe());
    });
  }
}
