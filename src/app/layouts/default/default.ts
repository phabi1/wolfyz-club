import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { NgClass, NgComponentOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  Type,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { distinctUntilChanged, filter, map, shareReplay, startWith, withLatestFrom } from 'rxjs';
import { ImpersonationBanner } from '../../components/auth/impersonation-banner/impersonation-banner';
import { Profile } from '../../components/auth/profile/profile';
import { NotificationBell } from '../../components/notification/bell/bell';
import { LAST_CAMPAIGN_KEY } from '../../guards/home-guard';
import { AuthService } from '../../services/auth.service';
import { campaignTabs } from './tabs';

@Component({
  selector: 'app-layouts-default',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    NgComponentOutlet,
    NgClass,
    MatIconModule,
    MatButtonModule,
    ImpersonationBanner,
    Profile,
    NotificationBell,
  ],
  templateUrl: './default.html',
  styleUrls: ['./default.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    // Height of the tab bar, for the elements fixed at the bottom of the pages
    '[style.--app-tabbar]': "tabs().length ? 'calc(4.25rem + env(safe-area-inset-bottom))' : '0px'",
  },
})
export class DefaultLayout {
  private router = inject(Router);
  private breakpointObserver = inject(BreakpointObserver);
  private authService = inject(AuthService);

  private sidebars: Record<string, () => Promise<Type<any>>> = {
    'membership-campaign': () =>
      import('../sidebars/campaign/campaign').then((m) => m.Campaign),
    settings: () => import('../sidebars/settings/settings').then((m) => m.SettingsSidebar),
  };

  sidenav = viewChild<MatSidenav>('sidenav');

  sidebar = signal<Type<any> | null>(null);

  isHandset = signal<boolean>(false);

  /** The campaign of the page, else the last one opened (see selectCampaignGuard) */
  private campaignId = signal<string | null>(this.currentCampaignId());

  /**
   * Phones: the main sections of the campaign in a bar at the bottom, the
   * menu opens from its last tab. None when the user can open none of them.
   */
  tabs = computed(() => {
    if (!this.isHandset()) {
      return [];
    }
    this.authService.permissions();
    return campaignTabs(this.campaignId(), (...anyOf) => this.authService.hasPermission(...anyOf));
  });

  constructor() {
    effect(() => {
      const subscription = this.breakpointObserver
        .observe([Breakpoints.Handset, Breakpoints.TabletPortrait])
        .pipe(
          map((result) => result.matches),
          shareReplay(),
        )
        .subscribe((isHandset) => {
          this.isHandset.set(isHandset);
        });
      return () => subscription.unsubscribe();
    });
    effect(() => {
      const subscription = this.router.events
        .pipe(filter((event) => event instanceof NavigationEnd))
        .subscribe(() => {
          this.campaignId.set(this.currentCampaignId());
          const sidenav = this.sidenav();
          if (this.isHandset() && sidenav) {
            sidenav.close();
          }
        });
      return () => subscription.unsubscribe();
    });
    effect(() => {
      const subciption = this.router.events
        .pipe(
          filter((event) => event instanceof NavigationEnd),
          startWith('default'),
          map(() => {
            let sidebard = 'default';

            let current = this.router.routerState.snapshot.root.firstChild;
            while (current) {
              if (current.data && current.data['sidebar']) {
                sidebard = current.data['sidebar'] as string;
              }
              current = current.firstChild;
            }
            return sidebard;
          }),
          distinctUntilChanged(),
        )
        .subscribe(async (sidebard) => {
          const fn = this.sidebars[sidebard];
          this.sidebar.set(fn ? await fn() : null);
        });
      return () => subciption.unsubscribe();
    });
  }

  private currentCampaignId(): string | null {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
    }
    const campaignId = route.paramMap.get('campaignId');
    if (campaignId) {
      return campaignId;
    }
    try {
      return localStorage.getItem(LAST_CAMPAIGN_KEY);
    } catch {
      return null;
    }
  }
}
