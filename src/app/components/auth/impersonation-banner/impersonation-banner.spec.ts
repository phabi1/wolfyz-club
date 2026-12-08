import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService, type Impersonator } from '../../../services/auth.service';
import { ImpersonationBanner } from './impersonation-banner';

describe('ImpersonationBanner', () => {
  const impersonator = signal<Impersonator | null>(null);
  const stopImpersonation = vi.fn();

  beforeEach(async () => {
    impersonator.set(null);
    stopImpersonation.mockReset();
    await TestBed.configureTestingModule({
      imports: [ImpersonationBanner],
      providers: [
        {
          provide: AuthService,
          useValue: { impersonator, displayName: signal('Jane Doe'), stopImpersonation },
        },
      ],
    }).compileComponents();
  });

  it('is hidden in an ordinary session', async () => {
    const fixture = TestBed.createComponent(ImpersonationBanner);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent.trim()).toBe('');
  });

  it('names both users and stops the impersonation', async () => {
    impersonator.set({ id: 'admin-1', username: 'admin@example.com' });
    const fixture = TestBed.createComponent(ImpersonationBanner);
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.textContent).toContain('Jane Doe');
    expect(element.textContent).toContain('admin@example.com');
    element.querySelector('button')!.click();
    expect(stopImpersonation).toHaveBeenCalled();
  });
});
