import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Navbar } from '../../../components/ui/navbar/navbar';
import { NavItem } from '../../../components/ui/navbar/nav-item';
import { LAST_CAMPAIGN_KEY } from '../../../guards/home-guard';
import { MEMBERSHIP_VIEW } from '../../../models/user/permission';
import { AuthService } from '../../../services/auth.service';
import { CampaignService } from '../../../services/membership/campaign.service';

/**
 * Sidebar of the settings: back to the campaign the user was in (the last
 * one opened, else the home page: the current campaign, see homeGuard), then
 * the pages of the settings.
 */
@Component({
  selector: 'app-layout-sidebar-settings',
  imports: [MatIconModule, Navbar, RouterLink],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsSidebar {
  private readonly campaignService = inject(CampaignService);
  private readonly authService = inject(AuthService);

  private readonly campaignId = this.lastCampaignId();

  readonly back = this.campaignId ? `/membership/campaign/${this.campaignId}` : '/';

  /** Title of that campaign, when it can be read */
  readonly campaignTitle = toSignal(
    this.campaignId && this.authService.hasPermission(...MEMBERSHIP_VIEW)
      ? this.campaignService.item(this.campaignId).pipe(
          map((campaign) => campaign.title),
          catchError(() => of(null)),
        )
      : of(null),
    { initialValue: null },
  );

  readonly links: NavItem[] = [
    {
      type: 'link',
      label: $localize`:@@settings.home:Home`,
      to: '/settings',
      icon: 'home',
      exact: true,
    },
    {
      type: 'link',
      label: $localize`:@@appearance.title:Appearance`,
      to: '/settings/appearance',
      icon: 'palette',
    },
  ];

  private lastCampaignId(): string | null {
    try {
      return localStorage.getItem(LAST_CAMPAIGN_KEY);
    } catch {
      return null;
    }
  }
}
