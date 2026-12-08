import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { catchError, map, Observable, of } from 'rxjs';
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

/**
 * The home page of the club is the current campaign (the one running today):
 * its dashboard, else the list of the campaigns. The users without access to
 * the memberships go to the first section they can open under the current
 * campaign, else under the last campaign opened in this browser, else to the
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

  return inject(CampaignService)
    .current()
    .pipe(
      catchError(() => of(null)),
      map((campaign) =>
        router.parseUrl(
          target(campaign?.id ?? (membership ? null : localStorage.getItem('campaignId'))),
        ),
      ),
    );
};
