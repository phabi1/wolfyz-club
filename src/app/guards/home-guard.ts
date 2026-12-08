import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { catchError, map, Observable, of } from 'rxjs';
import { MEMBERSHIP_VIEW, type Permission } from '../models/user/permission';
import { AuthService } from '../services/auth.service';
import { CampaignService } from '../services/membership/campaign.service';

/** Where the users without access to the memberships land, first allowed wins. */
const FALLBACKS: { url: string; permissions: Permission[] }[] = [
  { url: '/event/events', permissions: ['event.view'] },
  { url: '/billing/payments', permissions: ['billing.view'] },
  { url: '/users', permissions: ['users.manage'] },
  { url: '/roles', permissions: ['roles.manage'] },
];

/**
 * The home page of the club is the dashboard of the current campaign (the one
 * running today), else the list of the campaigns. The users without access to
 * the memberships go to the first section they can open. Must run after
 * isLoggedGuard.
 */
export const homeGuard: CanActivateFn = (): UrlTree | Observable<UrlTree> => {
  const router = inject(Router);
  const authService = inject(AuthService);

  if (!authService.hasPermission(...MEMBERSHIP_VIEW)) {
    const fallback = FALLBACKS.find((f) => authService.hasPermission(...f.permissions));
    return router.parseUrl(fallback?.url ?? '/forbidden');
  }

  return inject(CampaignService)
    .current()
    .pipe(
      catchError(() => of(null)),
      map((campaign) =>
        router.parseUrl(campaign ? `/membership/campaign/${campaign.id}` : '/membership/campaigns'),
      ),
    );
};
