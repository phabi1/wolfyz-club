import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, RouterStateSnapshot } from '@angular/router';

import { selectCampaignGuard } from './select-campaign-guard';

describe('selectCampaignGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => selectCampaignGuard(...guardParameters));

  beforeEach(() => {
    TestBed.configureTestingModule({});
    localStorage.removeItem('campaignId');
  });

  afterEach(() => localStorage.removeItem('campaignId'));

  const open = (campaignId: string) =>
    executeGuard(
      { params: { campaignId } } as unknown as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot,
    );

  it('remembers the campaign opened', () => {
    expect(open('12')).toBe(true);
    expect(localStorage.getItem('campaignId')).toBe('12');
  });

  it('ignores an invalid campaign id', () => {
    localStorage.setItem('campaignId', '12');
    expect(open('nope')).toBe(true);
    expect(localStorage.getItem('campaignId')).toBe('12');
  });
});
