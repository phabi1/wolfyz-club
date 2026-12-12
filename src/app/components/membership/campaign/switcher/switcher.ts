import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import type { Campaign } from '../../../../models/membership/campaign';
import { MEMBERSHIP_VIEW } from '../../../../models/user/permission';
import { AuthService } from '../../../../services/auth.service';
import { CampaignService } from '../../../../services/membership/campaign.service';

/** Where a campaign stands today */
export type CampaignStatus = 'running' | 'ended' | 'upcoming' | null;

/**
 * The campaign opened, on top of its menu: its title and where it stands
 * (running, ended, upcoming). Opens the list of the campaigns to go to
 * another one, and the page of all the campaigns.
 */
@Component({
  selector: 'app-membership-campaign-switcher',
  imports: [MatDividerModule, MatIconModule, MatMenuModule, RouterLink],
  templateUrl: './switcher.html',
  styleUrl: './switcher.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampaignSwitcher {
  private readonly campaignService = inject(CampaignService);
  private readonly authService = inject(AuthService);

  readonly campaignId = input.required<string | null>();

  /** The campaigns, the latest first; none when the user cannot read them */
  readonly campaigns = toSignal(
    this.authService.hasPermission(...MEMBERSHIP_VIEW)
      ? this.campaignService.items().pipe(
          map((response) => [...response.items].sort((a, b) => b.id - a.id)),
          catchError(() => of([] as Campaign[])),
        )
      : of([] as Campaign[]),
    { initialValue: [] as Campaign[] },
  );

  readonly campaign = computed(
    () => this.campaigns().find((campaign) => String(campaign.id) === this.campaignId()) ?? null,
  );

  readonly title = computed(
    () => this.campaign()?.title ?? $localize`:@@nav.campaign.switcher.unknown:Campaign`,
  );

  readonly status = computed(() => campaignStatus(this.campaign(), new Date()));

  readonly statusLabel = computed(() => {
    switch (this.status()) {
      case 'running':
        return $localize`:@@nav.campaign.switcher.running:Current campaign`;
      case 'ended':
        return $localize`:@@nav.campaign.switcher.ended:Ended campaign`;
      case 'upcoming':
        return $localize`:@@nav.campaign.switcher.upcoming:Upcoming campaign`;
      default:
        return $localize`:@@nav.campaign.switcher.change:Change campaign`;
    }
  });

  isOpened(campaign: Campaign): boolean {
    return String(campaign.id) === this.campaignId();
  }

  isRunning(campaign: Campaign): boolean {
    return campaignStatus(campaign, new Date()) === 'running';
  }
}

/** Running between its start and end dates (whole days), else ended or upcoming */
export function campaignStatus(campaign: Campaign | null, today: Date): CampaignStatus {
  if (!campaign?.start_date || !campaign?.end_date) {
    return null;
  }
  const day = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  if (day(today) < day(campaign.start_date)) {
    return 'upcoming';
  }
  if (day(today) > day(campaign.end_date)) {
    return 'ended';
  }
  return 'running';
}
