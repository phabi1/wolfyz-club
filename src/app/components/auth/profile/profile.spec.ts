import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { Profile } from './profile';

describe('Profile', () => {
  const displayName = signal('');

  const render = async (name: string) => {
    displayName.set(name);
    const fixture = TestBed.createComponent(Profile);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Profile],
      providers: [provideRouter([]), { provide: AuthService, useValue: { displayName } }],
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
    expect(navigate).toHaveBeenCalledWith('/auth/signout');
  });

  it('links to the settings', async () => {
    const element = await render('Jane Doe');
    const link = element.querySelector('a.settings') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/settings');
    expect(link.getAttribute('aria-label')).toBe('Settings');
  });
});
