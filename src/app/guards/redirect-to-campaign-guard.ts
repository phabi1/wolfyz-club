import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { LAST_CAMPAIGN_KEY } from './home-guard';

export const redirectToCampaignGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const campaignId = localStorage.getItem(LAST_CAMPAIGN_KEY);
  if (!!campaignId) {
    router.navigate([`/membership/campaign/${campaignId}`]);
    return false;
  } else {
    router.navigate(['/membership/campaigns']);
    return false;
  }
};
