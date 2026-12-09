import { CanActivateFn } from '@angular/router';
import { LAST_CAMPAIGN_KEY } from './home-guard';

/** Remembers the campaign opened: the home page opens it next time (see homeGuard) */
export const selectCampaignGuard: CanActivateFn = (route) => {
  const campaignId = String(route.params['campaignId'] ?? '');
  if (/^\d+$/.test(campaignId)) {
    localStorage.setItem(LAST_CAMPAIGN_KEY, campaignId);
  }
  return true;
};
