import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ConfigService } from '../../services/config.service';

import { DefaultLayout } from './default';

describe('DefaultLayout', () => {
  let component: DefaultLayout;
  let fixture: ComponentFixture<DefaultLayout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DefaultLayout],
      providers: [
        provideRouter([]),
        // No notifications service: no bell, no request
        { provide: ConfigService, useValue: new ConfigService() },
        {
          provide: AuthService,
          useValue: {
            impersonator: signal(null),
            displayName: signal(''),
            roles: signal([]),
            permissions: signal([]),
            hasPermission: () => true,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DefaultLayout);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the logo of the club in the header of the sidebar', () => {
    const logo = document.querySelector('mat-sidenav img.sidebar-logo') as HTMLImageElement;
    expect(logo.getAttribute('src')).toBe('img/logo.png');
    expect(logo.nextElementSibling?.textContent).toContain("Les Loups du Val d'Europe");
  });
});
