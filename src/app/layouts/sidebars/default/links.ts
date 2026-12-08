import type { NavLink } from '../../../components/ui/navbar/nav-item';
import { MEMBERSHIP_VIEW, type Permission } from '../../../models/user/permission';

/** A link shown when the user has at least one of the permissions (none: every user). */
export type SidebarLink = { item: NavLink; permissions?: Permission[] };

/** The sections of the club: the default sidebar, also under the campaign one. */
export const DEFAULT_LINKS: SidebarLink[] = [
  {
    permissions: ['billing.view'],
    item: {
      type: 'link',
      label: $localize`:@@nav.default.billing:Billing`,
      to: '/billing/payments',
    },
  },
  {
    permissions: ['event.view'],
    item: {
      type: 'link',
      label: $localize`:@@nav.default.events:Events`,
      to: '/event/events',
    },
  },
  {
    permissions: MEMBERSHIP_VIEW,
    item: {
      type: 'link',
      label: $localize`:@@nav.default.membership:Memberships`,
      to: '/membership',
    },
  },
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
];

/** The items of the links the permissions give access to. */
export function allowedLinks(
  links: SidebarLink[],
  hasPermission: (...anyOf: Permission[]) => boolean,
): NavLink[] {
  return links
    .filter((link) => !link.permissions || hasPermission(...link.permissions))
    .map((link) => link.item);
}
