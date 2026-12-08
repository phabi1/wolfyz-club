import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { map } from 'rxjs';
import { Profile } from '../../../components/auth/profile/profile';
import { Navbar } from '../../../components/ui/navbar/navbar';
import { NavItem } from '../../../components/ui/navbar/nav-item';
import { ATTENDANCE_VIEW, type Permission } from '../../../models/user/permission';
import { AuthService } from '../../../services/auth.service';
import { allowedLinks, DEFAULT_LINKS } from '../default/links';

@Component({
  selector: 'app-layout-sidebar-membership-campaign',
  imports: [RouterLink, Navbar, Profile],
  templateUrl: './campaign.html',
  styleUrl: './campaign.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Campaign {
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  campaignId = signal<string | null>('2');

  /**
   * Links the user's permissions give access to (the dashboard only needs the
   * section access), then the other sections of the club (default sidebar).
   */
  links = computed<NavItem[]>(() => {
    const campaignId = this.campaignId();
    this.authService.permissions();
    const links: { item: NavItem; permission?: Permission; permissions?: Permission[] }[] = [
      {
        item: {
          type: 'link',
          label: $localize`:@@nav.campaign.dashboard:Dashboard`,
          to: `/membership/campaign/${campaignId}`,
          exact: true,
        },
      },
      {
        permission: 'membership.subscription.view',
        item: {
          type: 'link',
          label: $localize`:@@nav.campaign.members:Members`,
          to: `/membership/campaign/${campaignId}/subscriptions`,
        },
      },
      {
        permission: 'membership.campaign.view',
        item: {
          type: 'link',
          label: $localize`:@@nav.campaign.periods:Periods`,
          to: `/membership/campaign/${campaignId}/periods`,
        },
      },
      {
        permission: 'membership.campaign.view',
        item: {
          type: 'link',
          label: $localize`:@@nav.campaign.lessons:Lessons`,
          to: `/membership/campaign/${campaignId}/lessons`,
        },
      },
      {
        permissions: ATTENDANCE_VIEW,
        item: {
          type: 'link',
          label: $localize`:@@nav.campaign.attendance:Attendance`,
          to: `/membership/campaign/${campaignId}/attendance`,
        },
      },
      {
        permission: 'membership.campaign.view',
        item: {
          type: 'link',
          label: $localize`:@@nav.campaign.wheels:Wheels`,
          to: `/membership/campaign/${campaignId}/wheels`,
        },
      },
      {
        permission: 'membership.request.view',
        item: {
          type: 'link',
          label: $localize`:@@nav.campaign.requests:Requests`,
          to: `/membership/campaign/${campaignId}/requests`,
        },
      },
      {
        permission: 'membership.campaign.view',
        item: {
          type: 'link',
          label: $localize`:@@nav.campaign.settings:Settings`,
          to: `/membership/campaign/${campaignId}/settings`,
        },
      },
    ];
    const campaignLinks = links
      .filter((link) => !link.permission || this.authService.hasPermission(link.permission))
      .filter((link) => !link.permissions || this.authService.hasPermission(...link.permissions))
      .map((link) => link.item);
    // Without "Memberships": it reopens the campaign the user is already in
    const clubLinks = allowedLinks(
      DEFAULT_LINKS.filter((link) => link.item.to !== '/membership'),
      (...anyOf) => this.authService.hasPermission(...anyOf),
    );
    return clubLinks.length ? [...campaignLinks, { type: 'divider' }, ...clubLinks] : campaignLinks;
  });

  constructor() {
    effect(() => {
      const subscription = this.route.params
        .pipe(map((params) => params['campaignId']))
        .subscribe((campaignId) => {
          if (!campaignId) {
            return;
          }
          this.campaignId.set(campaignId);
        });
      return () => subscription.unsubscribe();
    });
  }
}
