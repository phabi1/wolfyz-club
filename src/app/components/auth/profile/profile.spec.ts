import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { THEME_KEY, ThemeService } from '../../../services/ui/theme.service';
import { Profile } from './profile';

describe('Profile', () => {
  const displayName = signal('');

  const render = async (name: string) => {
    displayName.set(name);
    const fixture = TestBed.createComponent(Profile);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };

  afterEach(() => {
    localStorage.removeItem(THEME_KEY);
    document.documentElement.classList.remove('dark');
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Profile],
      providers: [{ provide: AuthService, useValue: { displayName } }],
    });
  });

  it('shows the initials and the name', async () => {
    const element = await render('Jane Marie Doe');
    expect(element.textContent).toContain('JM');
    expect(element.textContent).toContain('Jane Marie Doe');
  });

  it('falls back on the email', async () => {
    const element = await render('jane.doe@example.org');
    expect(element.textContent).toContain('JD');
  });

  it('logs out', async () => {
    const element = await render('Jane Doe');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    (element.querySelector('button.logout') as HTMLButtonElement).click();
    expect(navigate).toHaveBeenCalledWith('/logout');
  });

  it('chooses the theme in a menu', async () => {
    const element = await render('Jane Doe');
    (element.querySelector('button.theme') as HTMLButtonElement).click();
    await new Promise((resolve) => setTimeout(resolve));
    const items = Array.from(document.querySelectorAll('[mat-menu-item]')) as HTMLButtonElement[];
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('Light'),
      expect.stringContaining('Dark'),
      expect.stringContaining('System'),
    ]);

    items[1].click();
    expect(TestBed.inject(ThemeService).mode()).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
  });
});
