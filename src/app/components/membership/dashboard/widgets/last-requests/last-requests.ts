import { Component, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { campaignIdSnapshot } from '../../../../../utils/route';
import type { Request } from '../../../../../models/membership/request';
import { RequestService } from '../../../../../services/membership/request.service';
import { ListItem } from '../../../../ui/dashboard/widgets/list/item';
import { List } from '../../../../ui/dashboard/widgets/list/list';
import { Status } from '../../../request/status/status';
import { DatePipe } from '../../../../../pipes/date-pipe';

@Component({
  selector: 'app-membership-dashboard-widget-last-requests',
  imports: [List, ListItem, Status, RouterLink, DatePipe],
  templateUrl: './last-requests.html',
  styleUrls: ['./last-requests.css'],
})
export class LastRequests {
  private readonly requestService = inject(RequestService);

  /** Campaign of the page (membership/campaign/:campaignId) */
  readonly campaignId = signal(campaignIdSnapshot(inject(ActivatedRoute))).asReadonly();

  items = signal<Request[]>([]);

  public constructor() {
    effect(() => {
      const subscription = this.requestService
        .items(this.campaignId(), {
          size: 10,
          fields: ['firstname', 'lastname', 'status', 'updated_at'],
        })
        .subscribe({
          next: (res) => {
            this.items.set(res.items);
          },
          error: () => {
            this.items.set([]);
          },
        });
      return () => subscription.unsubscribe();
    });
  }
}
