import type { NavItem, NavLink } from '../../../components/ui/navbar/nav-item';
import type { Permission } from '../../../models/user/permission';

/** A link shown when the user has at least one of the permissions (none: every user). */
export type SidebarLink = { item: NavLink; permissions?: Permission[] };

/** A part of the menu, hidden when none of its links is allowed. */
export type SidebarGroup = { label: string; links: SidebarLink[] };

/**
 * The sections of the club, under the links of the campaign sidebar: their
 * paths are relative to the campaign (see app.routes.ts), the settings of the
 * campaign included (link Campaign of the club).
 */
export const DEFAULT_GROUPS: SidebarGroup[] = [
  {
    label: $localize`:@@nav.group.club:Club`,
    links: [
      {
        permissions: ['membership.campaign.view'],
        item: {
          type: 'link',
          label: $localize`:@@nav.campaign.settings:Campaign`,
          to: 'settings',
          icon: 'settings',
        },
      },
      {
        permissions: ['event.view'],
        item: {
          type: 'link',
          label: $localize`:@@nav.default.events:Events`,
          to: 'event/events',
          icon: 'event',
        },
      },
      {
        permissions: ['billing.view'],
        item: {
          type: 'link',
          label: $localize`:@@nav.default.billing:Billing`,
          to: 'billing/payments',
          icon: 'payments',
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
          to: 'users',
          icon: 'person',
        },
      },
      {
        permissions: ['roles.manage'],
        item: {
          type: 'link',
          label: $localize`:@@nav.default.roles:Roles`,
          to: 'roles',
          icon: 'admin_panel_settings',
        },
      },
    ],
  },
];

/**
 * The links (alone or in groups) the permissions give access to, without the
 * empty groups.
 */
export function allowedGroups(
  entries: (SidebarGroup | SidebarLink)[],
  hasPermission: (...anyOf: Permission[]) => boolean,
): NavItem[] {
  const allowed = (link: SidebarLink) => !link.permissions || hasPermission(...link.permissions);
  return entries.flatMap((entry): NavItem[] => {
    if ('item' in entry) {
      return allowed(entry) ? [entry.item] : [];
    }
    const children = entry.links.filter(allowed).map((link) => link.item);
    return children.length ? [{ type: 'group', label: entry.label, children }] : [];
  });
}
