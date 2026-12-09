import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, isObservable, Observable, of, throwError } from 'rxjs';
import type { Campaign } from '../models/membership/campaign';
import type { Permission } from '../models/user/permission';
import { AuthService } from '../services/auth.service';
import { CampaignService } from '../services/membership/campaign.service';
import { homeGuard } from './home-guard';

describe('homeGuard', () => {
  let permissions: Permission[];
  let current: Observable<Campaign | null>;
  let item: ReturnType<typeof vi.fn>;

  const run = async (): Promise<string> => {
    const result = TestBed.runInInjectionContext(() =>
      homeGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    const tree = (isObservable(result) ? await firstValueFrom(result) : result) as UrlTree;
    expect(tree).toBeInstanceOf(UrlTree);
    return TestBed.inject(Router).serializeUrl(tree);
  };

  afterEach(() => localStorage.removeItem('campaignId'));

  beforeEach(() => {
    localStorage.removeItem('campaignId');
    permissions = [];
    current = of(null);
    item = vi.fn((id: string) => of({ id: Number(id) } as Campaign));
    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthService,
          useValue: {
            hasPermission: (...anyOf: Permission[]) => anyOf.some((p) => permissions.includes(p)),
          },
        },
        { provide: CampaignService, useValue: { current: () => current, item } },
      ],
    });
  });

  it('opens the dashboard of the current campaign', async () => {
    permissions = ['membership.attendance.view'];
    current = of({ id: 7 } as Campaign);
    expect(await run()).toBe('/membership/campaign/7');
  });

  it('lists the campaigns when none is running', async () => {
    permissions = ['membership.campaign.view'];
    expect(await run()).toBe('/membership/campaigns');
  });

  it('opens the last campaign opened when none is running', async () => {
    permissions = ['membership.campaign.view'];
    localStorage.setItem('campaignId', '4');
    expect(await run()).toBe('/membership/campaign/4');
    expect(item).toHaveBeenCalledWith('4');
  });

  it('prefers the current campaign to the last opened', async () => {
    permissions = ['membership.campaign.view'];
    localStorage.setItem('campaignId', '4');
    current = of({ id: 7 } as Campaign);
    expect(await run()).toBe('/membership/campaign/7');
  });

  it('forgets the last campaign opened once it no longer exists', async () => {
    permissions = ['membership.campaign.view'];
    localStorage.setItem('campaignId', '4');
    item.mockReturnValue(throwError(() => new Error('404')));
    expect(await run()).toBe('/membership/campaigns');
    expect(localStorage.getItem('campaignId')).toBeNull();
  });

  it('lists the campaigns when the API fails', async () => {
    permissions = ['membership.campaign.view'];
    current = throwError(() => new Error('down'));
    expect(await run()).toBe('/membership/campaigns');
  });

  it('sends the users without access to the memberships to their first section', async () => {
    permissions = ['billing.view', 'users.manage'];
    current = of({ id: 7 } as Campaign);
    expect(await run()).toBe('/membership/campaign/7/billing/payments');
  });

  it('falls back on the last campaign opened when none is running', async () => {
    permissions = ['billing.view'];
    localStorage.setItem('campaignId', '4');
    expect(await run()).toBe('/membership/campaign/4/billing/payments');
  });

  it('shows the forbidden page to them when no campaign is known', async () => {
    permissions = ['billing.view'];
    expect(await run()).toBe('/forbidden');
  });

  it('shows the forbidden page to the users without any section', async () => {
    expect(await run()).toBe('/forbidden');
  });
});
