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
import { Navbar } from '../../../components/ui/navbar/navbar';
import { NavItem } from '../../../components/ui/navbar/nav-item';
import { ATTENDANCE_VIEW, MEMBERSHIP_VIEW, type Permission } from '../../../models/user/permission';
import { AuthService } from '../../../services/auth.service';
import {
  allowedGroups,
  DEFAULT_GROUPS,
  type SidebarGroup,
  type SidebarLink,
} from './club-links';

@Component({
  selector: 'app-layout-sidebar-membership-campaign',
  imports: [RouterLink, Navbar],
  templateUrl: './campaign.html',
  styleUrl: './campaign.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Campaign {
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  campaignId = signal<string | null>('2');

  /**
   * Groups of the links the user's permissions give access to (the dashboard
   * only needs the section access), then the other sections of the club.
   */
  links = computed<NavItem[]>(() => {
    const base = `/membership/campaign/${this.campaignId()}`;
    this.authService.permissions();
    const link = (label: string, to: string, permissions?: Permission[], exact = false): SidebarLink => ({
      permissions,
      item: { type: 'link', label, to, exact },
    });
    const campaignGroups: SidebarGroup[] = [
      {
        label: $localize`:@@nav.group.campaign:Campaign`,
        links: [
          link($localize`:@@nav.campaign.dashboard:Dashboard`, base, MEMBERSHIP_VIEW, true),
          link($localize`:@@nav.campaign.settings:Settings`, `${base}/settings`, ['membership.campaign.view']),
        ],
      },
      {
        label: $localize`:@@nav.group.members:Members`,
        links: [
          link($localize`:@@nav.campaign.members:Members`, `${base}/subscriptions`, ['membership.subscription.view']),
          link($localize`:@@nav.campaign.requests:Requests`, `${base}/requests`, ['membership.request.view']),
        ],
      },
      {
        label: $localize`:@@nav.group.lessons:Planning`,
        links: [
          link($localize`:@@nav.campaign.periods:Periods`, `${base}/periods`, ['membership.campaign.view']),
          link($localize`:@@nav.campaign.lessons:Lessons`, `${base}/lessons`, ['membership.campaign.view']),
          link($localize`:@@nav.campaign.attendance:Attendance`, `${base}/attendance`, ATTENDANCE_VIEW),
          link($localize`:@@nav.campaign.wheels:Wheels`, `${base}/wheels`, ['membership.campaign.view']),
        ],
      },
    ];
    const clubGroups = DEFAULT_GROUPS.map((group) => ({
      ...group,
      links: group.links.map((l) => ({ ...l, item: { ...l.item, to: `${base}/${l.item.to}` } })),
    }));
    return allowedGroups([...campaignGroups, ...clubGroups], (...anyOf) =>
      this.authService.hasPermission(...anyOf),
    );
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
