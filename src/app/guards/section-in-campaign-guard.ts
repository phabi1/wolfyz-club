import { inject } from '@angular/core';
import { CanActivateChildFn, Router, UrlTree } from '@angular/router';
import { catchError, map, Observable, of } from 'rxjs';
import { MEMBERSHIP_VIEW } from '../models/user/permission';
import { AuthService } from '../services/auth.service';
import { CampaignService } from '../services/membership/campaign.service';

/**
 * The sections of the club (events, billing, users, roles) live under a
 * campaign, for its sidebar: an old URL without campaign goes under the last
 * campaign opened, else the current one. When none is known (or the user
 * cannot read the campaigns), the page is shown without sidebar.
 */
export const sectionInCampaignGuard: CanActivateChildFn = (
  _route,
  state,
): true | UrlTree | Observable<true | UrlTree> => {
  const router = inject(Router);
  const under = (campaignId: string | number) =>
    router.parseUrl(`/membership/campaign/${campaignId}${state.url}`);

  const remembered = localStorage.getItem('campaignId');
  if (remembered) {
    return under(remembered);
  }
  if (!inject(AuthService).hasPermission(...MEMBERSHIP_VIEW)) {
    return true;
  }
  return inject(CampaignService)
    .current()
    .pipe(
      map((campaign) => (campaign ? under(campaign.id) : true as const)),
      catchError(() => of(true as const)),
    );
};
