import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { LAST_CAMPAIGN_KEY } from '../../../guards/home-guard';
import { AuthService } from '../../../services/auth.service';
import { CampaignService } from '../../../services/membership/campaign.service';
import { SettingsSidebar } from './settings';

describe('SettingsSidebar', () => {
  const item = vi.fn();
  let membership = true;

  const render = async () => {
    TestBed.configureTestingModule({
      imports: [SettingsSidebar],
      providers: [
        provideRouter([]),
        { provide: CampaignService, useValue: { item } },
        { provide: AuthService, useValue: { hasPermission: () => membership } },
      ],
    });
    const fixture = TestBed.createComponent(SettingsSidebar);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    item.mockReset();
    membership = true;
  });

  afterEach(() => localStorage.removeItem(LAST_CAMPAIGN_KEY));

  it('goes back to the last campaign opened, with its title', async () => {
    localStorage.setItem(LAST_CAMPAIGN_KEY, '7');
    item.mockReturnValue(of({ id: 7, title: 'Season 2026' }));
    const element = await render();

    const back = element.querySelector('a.back') as HTMLAnchorElement;
    expect(back.getAttribute('href')).toBe('/membership/campaign/7');
    expect(back.textContent).toContain('Back to the campaign');
    expect(back.textContent).toContain('Season 2026');
    expect(item).toHaveBeenCalledWith('7');
  });

  it('goes back home without a campaign opened', async () => {
    const element = await render();
    expect((element.querySelector('a.back') as HTMLAnchorElement).getAttribute('href')).toBe('/');
    expect(item).not.toHaveBeenCalled();
  });

  it('goes back without the title when the campaign cannot be read', async () => {
    localStorage.setItem(LAST_CAMPAIGN_KEY, '7');
    item.mockReturnValue(throwError(() => new Error('gone')));
    const element = await render();
    expect((element.querySelector('a.back') as HTMLAnchorElement).getAttribute('href')).toBe(
      '/membership/campaign/7',
    );
    expect(element.querySelector('a.back')?.textContent).not.toContain('Season');
  });

  it('does not read the campaign without access to the memberships', async () => {
    localStorage.setItem(LAST_CAMPAIGN_KEY, '7');
    membership = false;
    await render();
    expect(item).not.toHaveBeenCalled();
  });

  it('lists the pages of the settings', async () => {
    const element = await render();
    const links = Array.from(element.querySelectorAll('app-ui-navbar a')) as HTMLAnchorElement[];
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/settings', '/settings/appearance']);
  });
});
