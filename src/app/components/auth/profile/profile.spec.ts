import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { Profile, roleLabel } from './profile';

describe('Profile', () => {
  const displayName = signal('');
  const roles = signal<string[]>([]);

  const render = async (name: string, userRoles: string[] = []) => {
    displayName.set(name);
    roles.set(userRoles);
    const fixture = TestBed.createComponent(Profile);
    await fixture.whenStable();
    return fixture;
  };

  /** Opens the menu of the profile, gives its items */
  const openMenu = async (fixture: Awaited<ReturnType<typeof render>>) => {
    (fixture.nativeElement.querySelector('button.more') as HTMLButtonElement).click();
    await fixture.whenStable();
    return document.querySelector('.mat-mdc-menu-panel') as HTMLElement;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Profile],
      providers: [provideRouter([]), { provide: AuthService, useValue: { displayName, roles } }],
    });
  });

  it('shows the initials, the name and the role', async () => {
    const element = (await render('Jane Marie Doe', ['encadrant', 'secretaire'])).nativeElement as HTMLElement;
    expect(element.querySelector('.avatar')?.textContent?.trim()).toBe('JM');
    expect(element.querySelector('.name')?.textContent).toContain('Jane Marie Doe');
    expect(element.querySelector('.role')?.textContent).toBe('Secretary');
  });

  it('falls back on the email, without a role', async () => {
    const element = (await render('jane.doe@example.org')).nativeElement as HTMLElement;
    expect(element.textContent).toContain('JD');
    expect(element.querySelector('.role')).toBeNull();
  });

  it('logs out from its menu', async () => {
    const menu = await openMenu(await render('Jane Doe'));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    (menu.querySelector('button.logout') as HTMLButtonElement).click();
    expect(navigate).toHaveBeenCalledWith('/auth/signout');
  });

  it('links to the settings and the appearance from its menu', async () => {
    const menu = await openMenu(await render('Jane Doe'));
    expect(menu.querySelector('a.settings')?.getAttribute('href')).toBe('/settings');
    expect(menu.querySelector('a.appearance')?.getAttribute('href')).toBe('/settings/appearance');
  });
});

describe('roleLabel', () => {
  it('gives the most important role known', () => {
    expect(roleLabel(['encadrant', 'admin'])).toBe('Administrator');
    expect(roleLabel(['site'])).toBeNull();
    expect(roleLabel([])).toBeNull();
  });
});
