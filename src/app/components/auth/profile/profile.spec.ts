import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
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
    element.querySelector('button')!.click();
    expect(navigate).toHaveBeenCalledWith('/logout');
  });
});
