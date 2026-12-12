import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { provideTestDefaults } from '../../../../../testing/test-providers';
import type { Campaign } from '../../../../models/membership/campaign';
import { AuthService } from '../../../../services/auth.service';
import { CampaignSwitcher, campaignStatus } from './switcher';

describe('campaignStatus', () => {
  const campaign = (start: string, end: string) =>
    ({ id: 1, title: 'x', start_date: new Date(start), end_date: new Date(end) }) as Campaign;
  const today = new Date(2026, 11, 12);

  it('tells where a campaign stands today', () => {
    expect(campaignStatus(campaign('2026-09-01', '2027-06-30'), today)).toBe('running');
    expect(campaignStatus(campaign('2025-09-01', '2026-06-30'), today)).toBe('ended');
    expect(campaignStatus(campaign('2027-09-01', '2028-06-30'), today)).toBe('upcoming');
    expect(campaignStatus(campaign('2026-09-01', '2026-12-12'), today)).toBe('running');
    expect(campaignStatus(null, today)).toBeNull();
  });
});

describe('CampaignSwitcher', () => {
  const permissions = signal<string[]>(['membership.campaign.view']);

  const render = async (campaignId: string) => {
    TestBed.configureTestingModule({
      imports: [CampaignSwitcher],
      providers: [
        provideTestDefaults(),
        {
          provide: AuthService,
          useValue: {
            permissions,
            hasPermission: (...anyOf: string[]) => anyOf.some((p) => permissions().includes(p)),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(CampaignSwitcher);
    fixture.componentRef.setInput('campaignId', campaignId);
    TestBed.inject(HttpTestingController)
      .expectOne('http://api.test/membership/campaigns')
      .flush({
        items: [
          { id: 1, title: '2020-2021', start_date: '2020-09-01', end_date: '2021-06-30' },
          { id: 2, title: '2099-2100', start_date: '2099-09-01', end_date: '2100-06-30' },
        ],
        total: 2,
      });
    await fixture.whenStable();
    return fixture;
  };

  it('shows the title of the campaign opened and where it stands', async () => {
    const element = (await render('1')).nativeElement as HTMLElement;
    expect(element.querySelector('.title')?.textContent).toBe('2020-2021');
    expect(element.querySelector('.status')?.textContent).toBe('Ended campaign');
  });

  it('lists the campaigns, the latest first, then all the campaigns', async () => {
    const fixture = await render('2');
    (fixture.nativeElement.querySelector('button.switcher') as HTMLButtonElement).click();
    await fixture.whenStable();
    const items = Array.from(document.querySelectorAll('.mat-mdc-menu-item')) as HTMLAnchorElement[];
    expect(items.map((item) => item.getAttribute('href'))).toEqual([
      '/membership/campaign/2',
      '/membership/campaign/1',
      '/membership/campaigns',
    ]);
    expect(items[0].getAttribute('aria-current')).toBe('page');
  });
});
