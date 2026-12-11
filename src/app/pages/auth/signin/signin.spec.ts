import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../../services/auth.service';
import { Signin } from './signin';

describe('Signin', () => {
  const init = vi.fn();
  const login = vi.fn();

  beforeEach(() => {
    init.mockReset().mockResolvedValue(undefined);
    login.mockReset();
    TestBed.configureTestingModule({
      imports: [Signin],
      providers: [{ provide: AuthService, useValue: { init, login } }],
    });
  });

  const render = async () => {
    const fixture = TestBed.createComponent(Signin);
    await fixture.whenStable();
    return fixture;
  };

  it('asks for no code', async () => {
    const element = (await render()).nativeElement as HTMLElement;
    expect(element.querySelector('input')).toBeNull();
  });

  it('signs in with the identity provider, back to the home page', async () => {
    const fixture = await render();
    await fixture.componentInstance.signin();
    expect(init).toHaveBeenCalled();
    expect(login).toHaveBeenCalledWith('/');
  });

  it('still redirects when the discovery fails', async () => {
    init.mockRejectedValue(new Error('unreachable'));
    const fixture = await render();
    await fixture.componentInstance.signin();
    expect(login).toHaveBeenCalledWith('/');
  });
});
