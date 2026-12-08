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

  /** "Group: link, link" for each group of the menu */
  const groups = () =>
    component
      .links()
      .map((group) =>
        group.type === 'group'
          ? `${group.label}: ${group.children.map((link) => (link as NavLink).label).join(', ')}`
          : group.type,
      );

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows only the sections the permissions give access to', () => {
    permissions.set(['membership.request.view']);
    expect(groups()).toEqual(['Campaign: Dashboard', 'Members: Requests']);

    permissions.set(['membership.campaign.view', 'membership.subscription.view']);
    expect(groups()).toEqual([
      'Campaign: Dashboard, Settings',
      'Members: Members',
      'Lessons: Periods, Lessons, Wheels',
    ]);

    permissions.set(['membership.campaign.view', 'membership.campaign.edit']);
    expect(groups()).toEqual([
      'Campaign: Dashboard, Settings',
      'Lessons: Periods, Lessons, Attendance, Wheels',
    ]);
  });

  it('gives the coaches only the attendance register', () => {
    permissions.set(['membership.attendance.edit']);
    expect(groups()).toEqual(['Campaign: Dashboard', 'Lessons: Attendance']);
  });

  it('adds the other sections of the club the permissions give access to', () => {
    permissions.set(['membership.request.view', 'billing.view', 'event.view', 'users.manage', 'roles.manage']);
    expect(groups().slice(2)).toEqual([
      'Club: Events',
      'Finances: Billing',
      'Administration: Users, Roles',
    ]);
  });
});
