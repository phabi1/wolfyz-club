import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { PALETTE_KEY, THEME_KEY, ThemeService } from '../../../services/ui/theme.service';
import { SettingsHome } from './home';

describe('SettingsHome', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SettingsHome],
      providers: [provideRouter([]), { provide: AuthService, useValue: { displayName: signal('Jane Doe') } }],
    });
  });

  afterEach(() => {
    localStorage.removeItem(THEME_KEY);
    localStorage.removeItem(PALETTE_KEY);
    document.documentElement.classList.remove('dark');
    document.documentElement.style.colorScheme = '';
    delete document.documentElement.dataset['palette'];
  });

  it('shows the user and the appearance chosen, linked to its page', async () => {
    TestBed.inject(ThemeService).set('dark');
    TestBed.inject(ThemeService).setPalette('loups');
    const fixture = TestBed.createComponent(SettingsHome);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.trail')?.textContent).toContain('Settings');
    expect(element.querySelector('.avatar')?.textContent).toContain('JD');
    expect(element.textContent).toContain('Jane Doe');
    const row = element.querySelector('a.row') as HTMLAnchorElement;
    expect(row.getAttribute('href')).toBe('/settings/appearance');
    expect(row.textContent).toContain('Appearance');
    expect(row.textContent).toContain('Dark · Wolves');
  });
});
