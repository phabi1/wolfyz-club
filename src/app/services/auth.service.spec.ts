import { TestBed } from '@angular/core/testing';
import { OAuthService } from 'angular-oauth2-oidc';
import { Subject } from 'rxjs';
import { AuthService } from './auth.service';
import { ConfigService } from './config.service';

describe('AuthService impersonation', () => {
  let claims: Record<string, unknown> | null;
  let oauth: { events: Subject<unknown>; getIdentityClaims: () => unknown; logOut: ReturnType<typeof vi.fn> };
  let service: AuthService;
  let navigated: string[];

  const config: Record<string, string> = {
    'auth.issuer': 'https://auth.example.com',
    'auth.clientId': 'club',
    'auth.redirectUri': 'https://club.example.com',
  };

  beforeEach(() => {
    claims = { sub: 'member-1', name: 'Jane Doe', email: 'jane@example.com' };
    oauth = { events: new Subject(), getIdentityClaims: () => claims, logOut: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: OAuthService, useValue: oauth },
        { provide: ConfigService, useValue: { get: (key: string, fallback: unknown = null) => config[key] ?? fallback } },
      ],
    });
    service = TestBed.inject(AuthService);
    navigated = [];
    service.navigate = (url: string) => navigated.push(url);
  });

  it('has no impersonator in an ordinary session', () => {
    expect(service.impersonator()).toBeNull();
    expect(service.displayName()).toBe('Jane Doe');
  });

  it('gives the first name, else the display name', () => {
    expect(service.firstName()).toBe('Jane Doe');

    claims = { ...claims, given_name: 'Jane' };
    oauth.events.next({ type: 'token_received' });
    expect(service.firstName()).toBe('Jane');
  });

  it('reads the impersonator claim', () => {
    claims = { ...claims, impersonator: { id: 'admin-1', username: 'admin@example.com' } };
    oauth.events.next({ type: 'token_received' });

    expect(service.impersonator()).toEqual({ id: 'admin-1', username: 'admin@example.com' });
  });

  it('ignores a malformed impersonator claim', () => {
    claims = { ...claims, impersonator: 'admin-1' };
    oauth.events.next({ type: 'token_received' });

    expect(service.impersonator()).toBeNull();
  });

  it('drops the local tokens before starting the impersonation on the auth server', () => {
    service.startImpersonation('https://auth.example.com/impersonate?ticket=abc');

    expect(oauth.logOut).toHaveBeenCalledWith(true);
    expect(navigated).toEqual(['https://auth.example.com/impersonate?ticket=abc']);
  });

  it('stops the impersonation on the auth server and comes back to the club', () => {
    service.stopImpersonation();

    expect(oauth.logOut).toHaveBeenCalledWith(true);
    expect(navigated).toEqual([
      'https://auth.example.com/impersonate/stop?client_id=club&redirect_uri=https%3A%2F%2Fclub.example.com',
    ]);
  });
});
