import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideTestDefaults } from '../../../../testing/test-providers';
import type { NavLink } from '../../../components/ui/navbar/nav-item';
import { AuthService } from '../../../services/auth.service';
import { Campaign } from './campaign';

describe('Campaign', () => {
  let component: Campaign;
  let fixture: ComponentFixture<Campaign>;
  const permissions = signal<string[]>([]);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Campaign],
      providers: [
        provideTestDefaults(),
        {
          provide: AuthService,
          useValue: {
            permissions,
            displayName: signal('Jane Doe'),
            hasPermission: (...anyOf: string[]) => anyOf.some((p) => permissions().includes(p)),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Campaign);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  const labels = () =>
    component.links().map((item) => (item.type === 'divider' ? '---' : (item as NavLink).label));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows only the sections the permissions give access to', () => {
    permissions.set(['membership.request.view']);
    expect(labels()).toEqual(['Dashboard', 'Requests']);

    permissions.set(['membership.campaign.view', 'membership.subscription.view']);
    expect(labels()).toEqual(['Dashboard', 'Members', 'Periods', 'Lessons', 'Wheels', 'Settings']);

    permissions.set(['membership.campaign.view', 'membership.campaign.edit']);
    expect(labels()).toEqual(['Dashboard', 'Periods', 'Lessons', 'Attendance', 'Wheels', 'Settings']);
  });

  it('gives the coaches only the attendance register', () => {
    permissions.set(['membership.attendance.edit']);
    expect(labels()).toEqual(['Dashboard', 'Attendance']);
  });

  it('adds the sections of the club the permissions give access to', () => {
    permissions.set(['membership.campaign.view', 'billing.view', 'event.view', 'users.manage', 'roles.manage']);
    expect(labels().slice(labels().indexOf('---'))).toEqual([
      '---', 'Billing', 'Events', 'Users', 'Roles',
    ]);
  });
});
