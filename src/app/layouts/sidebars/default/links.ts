import type { NavGroup, NavLink } from '../../../components/ui/navbar/nav-item';
import { MEMBERSHIP_VIEW, type Permission } from '../../../models/user/permission';

/** A link shown when the user has at least one of the permissions (none: every user). */
export type SidebarLink = { item: NavLink; permissions?: Permission[] };

/** A part of the menu, hidden when none of its links is allowed. */
export type SidebarGroup = { label: string; links: SidebarLink[] };

export const MEMBERSHIPS_LINK: SidebarLink = {
  permissions: MEMBERSHIP_VIEW,
  item: {
    type: 'link',
    label: $localize`:@@nav.default.membership:Memberships`,
    to: '/membership',
  },
};

/** The sections of the club: the default sidebar, also under the campaign one. */
export const DEFAULT_GROUPS: SidebarGroup[] = [
  {
    label: $localize`:@@nav.group.club:Club`,
    links: [
      MEMBERSHIPS_LINK,
      {
        permissions: ['event.view'],
        item: {
          type: 'link',
          label: $localize`:@@nav.default.events:Events`,
          to: '/event/events',
        },
      },
    ],
  },
  {
    label: $localize`:@@nav.group.finances:Finances`,
    links: [
      {
        permissions: ['billing.view'],
        item: {
          type: 'link',
          label: $localize`:@@nav.default.billing:Billing`,
          to: '/billing/payments',
        },
      },
    ],
  },
  {
    label: $localize`:@@nav.group.administration:Administration`,
    links: [
      {
        permissions: ['users.manage'],
        item: {
          type: 'link',
          label: $localize`:@@nav.default.users:Users`,
          to: '/users',
        },
      },
      {
        permissions: ['roles.manage'],
        item: {
          type: 'link',
          label: $localize`:@@nav.default.roles:Roles`,
          to: '/roles',
        },
      },
    ],
  },
];

/** The groups with the links the permissions give access to, without the empty ones. */
export function allowedGroups(
  groups: SidebarGroup[],
  hasPermission: (...anyOf: Permission[]) => boolean,
): NavGroup[] {
  return groups
    .map((group) => ({
      type: 'group' as const,
      label: group.label,
      children: group.links
        .filter((link) => !link.permissions || hasPermission(...link.permissions))
        .map((link) => link.item),
    }))
    .filter((group) => group.children.length > 0);
}
