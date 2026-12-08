import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, isObservable, Observable, of, throwError } from 'rxjs';
import type { Campaign } from '../models/membership/campaign';
import type { Permission } from '../models/user/permission';
import { AuthService } from '../services/auth.service';
import { CampaignService } from '../services/membership/campaign.service';
import { sectionInCampaignGuard } from './section-in-campaign-guard';

describe('sectionInCampaignGuard', () => {
  let permissions: Permission[];
  let current: Observable<Campaign | null>;

  const run = async (url: string): Promise<string | true> => {
    const result = TestBed.runInInjectionContext(() =>
      sectionInCampaignGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );
    const value = isObservable(result) ? await firstValueFrom(result) : result;
    return value instanceof UrlTree ? TestBed.inject(Router).serializeUrl(value) : (value as true);
  };

  beforeEach(() => {
    localStorage.removeItem('campaignId');
    permissions = ['membership.campaign.view'];
    current = of(null);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthService,
          useValue: {
            hasPermission: (...anyOf: Permission[]) => anyOf.some((p) => permissions.includes(p)),
          },
        },
        { provide: CampaignService, useValue: { current: () => current } },
      ],
    });
  });

  afterEach(() => localStorage.removeItem('campaignId'));

  it('moves the section under the last campaign opened', async () => {
    localStorage.setItem('campaignId', '4');
    expect(await run('/event/events/12?tab=2')).toBe('/membership/campaign/4/event/events/12?tab=2');
  });

  it('uses the current campaign when none was opened', async () => {
    current = of({ id: 7 } as Campaign);
    expect(await run('/users')).toBe('/membership/campaign/7/users');
  });

  it('shows the page without sidebar when no campaign is known', async () => {
    expect(await run('/billing/payments')).toBe(true);
    current = throwError(() => new Error('down'));
    expect(await run('/billing/payments')).toBe(true);
  });

  it('does not ask the campaigns of the users who cannot read them', async () => {
    permissions = ['billing.view'];
    current = throwError(() => new Error('should not be called'));
    expect(await run('/billing/payments')).toBe(true);
  });
});
