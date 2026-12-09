import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { catchError, map, Observable, of, switchMap } from 'rxjs';
import { MEMBERSHIP_VIEW, type Permission } from '../models/user/permission';
import { AuthService } from '../services/auth.service';
import { CampaignService } from '../services/membership/campaign.service';

/**
 * Where the users without access to the memberships land, first allowed wins
 * (paths under the campaign).
 */
const FALLBACKS: { path: string; permissions: Permission[] }[] = [
  { path: '/event/events', permissions: ['event.view'] },
  { path: '/billing/payments', permissions: ['billing.view'] },
  { path: '/users', permissions: ['users.manage'] },
  { path: '/roles', permissions: ['roles.manage'] },
];

/** Last campaign opened in this browser (see selectCampaignGuard) */
export const LAST_CAMPAIGN_KEY = 'campaignId';

/**
 * The home page of the club is the current campaign (the one running today),
 * else the last campaign opened in this browser: its dashboard, else the list
 * of the campaigns to choose one. The users without access to the memberships
 * go to the first section they can open under that campaign, else to the
 * forbidden page. Must run after isLoggedGuard.
 */
export const homeGuard: CanActivateFn = (): Observable<UrlTree> => {
  const router = inject(Router);
  const authService = inject(AuthService);
  const membership = authService.hasPermission(...MEMBERSHIP_VIEW);
  const fallback = FALLBACKS.find((f) => authService.hasPermission(...f.permissions));

  const target = (campaignId: string | number | null): string => {
    if (membership) {
      return campaignId ? `/membership/campaign/${campaignId}` : '/membership/campaigns';
    }
    return fallback && campaignId ? `/membership/campaign/${campaignId}${fallback.path}` : '/forbidden';
  };

  const campaignService = inject(CampaignService);

  /** The last campaign opened, forgotten once it no longer exists */
  const lastOpened = (): Observable<string | null> => {
    const campaignId = localStorage.getItem(LAST_CAMPAIGN_KEY);
    if (!campaignId || !membership) {
      // Without the memberships, the campaign cannot be read: used as is
      return of(campaignId);
    }
    return campaignService.item(campaignId).pipe(
      map(() => campaignId),
      catchError(() => {
        localStorage.removeItem(LAST_CAMPAIGN_KEY);
        return of(null);
      }),
    );
  };

  return campaignService.current().pipe(
    catchError(() => of(null)),
    switchMap((campaign) => (campaign ? of(campaign.id) : lastOpened())),
    map((campaignId) => router.parseUrl(target(campaignId))),
  );
};
