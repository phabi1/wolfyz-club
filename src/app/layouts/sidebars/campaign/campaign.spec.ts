import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideTestDefaults } from '../../../../testing/test-providers';
import type { NavGroup, NavLink } from '../../../components/ui/navbar/nav-item';
import { Router } from '@angular/router';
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
            hasPermission: (...anyOf: string[]) => anyOf.some((p) => permissions().includes(p)),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Campaign);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  /** "Group: link, link" for each group of the menu, the label of a link alone */
  const groups = () =>
    component
      .links()
      .map((item) =>
        item.type === 'group'
          ? `${item.label}: ${item.children.map((link) => (link as NavLink).label).join(', ')}`
          : item.type === 'link'
            ? item.label
            : item.type,
      );

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('takes the campaign of the page shown', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([{ path: 'membership/campaign/:campaignId', children: [{ path: 'lessons', children: [] }] }]);
    await router.navigateByUrl('/membership/campaign/7/lessons');
    expect(component.campaignId()).toBe('7');
  });

  it('shows only the sections the permissions give access to', () => {
    permissions.set(['membership.request.view']);
    expect(groups()).toEqual(['Dashboard', 'Members: Requests']);

    permissions.set(['membership.campaign.view', 'membership.subscription.view']);
    expect(groups()).toEqual([
      'Dashboard',
      'Members: Members',
      'Planning: Periods, Lessons, Wheels',
      'Club: Campaign',
    ]);

    permissions.set(['membership.campaign.view', 'membership.campaign.edit']);
    expect(groups()).toEqual([
      'Dashboard',
      'Planning: Periods, Lessons, Attendance, Wheels',
      'Club: Campaign',
    ]);
  });

  it('gives the coaches only the attendance register', () => {
    permissions.set(['membership.attendance.edit']);
    expect(groups()).toEqual(['Dashboard', 'Planning: Attendance']);
  });

  it('shows the dashboard on top, with its icon', () => {
    permissions.set(['membership.request.view']);
    expect(component.links()[0]).toEqual(
      expect.objectContaining({ type: 'link', label: 'Dashboard', icon: 'dashboard' }),
    );
  });

  it('gives an icon to every link', () => {
    permissions.set([
      'membership.campaign.view',
      'membership.campaign.edit',
      'membership.subscription.view',
      'membership.request.view',
      'event.view',
      'billing.view',
      'users.manage',
      'roles.manage',
    ]);
    const links = component
      .links()
      .flatMap((item) => (item.type === 'group' ? item.children : [item])) as NavLink[];
    expect(links).toHaveLength(12);
    expect(links.filter((link) => !link.icon)).toEqual([]);
  });

  it('puts the settings of the campaign in the club, as Campaign', () => {
    permissions.set(['membership.campaign.view', 'billing.view']);
    expect(groups().at(-1)).toBe('Club: Campaign, Billing');
    const club = component.links().at(-1) as NavGroup;
    expect((club.children[0] as NavLink).to).toBe(
      `/membership/campaign/${component.campaignId()}/settings`,
    );
  });

  it('adds the other sections of the club the permissions give access to', () => {
    permissions.set([
      'membership.request.view',
      'billing.view',
      'event.view',
      'users.manage',
      'roles.manage',
    ]);
    expect(groups().slice(2)).toEqual(['Club: Events, Billing', 'Administration: Users, Roles']);
  });

  it('keeps the sections of the club under the campaign', () => {
    permissions.set(['billing.view']);
    expect(groups()).toEqual(['Club: Billing']);
    const billing = (component.links()[0] as NavGroup).children[0] as NavLink;
    expect(billing.to).toBe(`/membership/campaign/${component.campaignId()}/billing/payments`);
  });
});
