import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type HistoryItem = {
  // As logged by the API (wolf-memberships.request_log)
  status?: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'paid' | 'payment_resent' | 'archived' | string;
  reason?: string;
  params?: {
    reason?: string;
  };
  changed_by?: {
    display_name?: string;
  };
  created_at?: string | Date;
  changed_at?: string | Date;
};

@Component({
  selector: 'app-membership-request-details-status-history',
  imports: [],
  templateUrl: './status-history.html',
  styleUrls: ['./status-history.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusHistory {
  history = input<HistoryItem[]>([]);
  // Latest first, without reversing the store's array in place
  items = computed(() => [...this.history()].reverse());
  empty = computed(() => this.history().length === 0);
  readonly unknownLabel = $localize`:@@membership.requests.unknown:Unknown`;
  readonly noReasonLabel = $localize`:@@membership.requests.noReasonProvided:No reason provided`;
  readonly notSpecifiedLabel = $localize`:@@membership.requests.notSpecified:Not specified`;
}
