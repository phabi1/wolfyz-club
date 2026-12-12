import { ATTENDANCE_VIEW, MEMBERSHIP_VIEW, type Permission } from '../../models/user/permission';

/** A tab of the bar of the phones: a section of the campaign */
export type Tab = { label: string; icon: string; to: string; exact: boolean };

const TABS: (Omit<Tab, 'to'> & { path: string; permissions: Permission[] })[] = [
  {
    label: $localize`:@@nav.tab.home:Home`,
    icon: 'dashboard',
    path: '',
    exact: true,
    permissions: MEMBERSHIP_VIEW,
  },
  {
    label: $localize`:@@nav.campaign.members:Members`,
    icon: 'groups',
    path: '/subscriptions',
    exact: false,
    permissions: ['membership.subscription.view'],
  },
  {
    label: $localize`:@@nav.campaign.attendance:Attendance`,
    icon: 'how_to_reg',
    path: '/attendance',
    exact: false,
    permissions: ATTENDANCE_VIEW,
  },
  {
    label: $localize`:@@nav.campaign.lessons:Lessons`,
    icon: 'school',
    path: '/lessons',
    exact: false,
    permissions: ['membership.campaign.view'],
  },
];

/**
 * The tabs of the campaign the permissions give access to (the menu, with
 * every section, opens from the last tab "More"). None without a campaign.
 */
export function campaignTabs(
  campaignId: string | null,
  hasPermission: (...anyOf: Permission[]) => boolean,
): Tab[] {
  if (!campaignId) {
    return [];
  }
  const base = `/membership/campaign/${campaignId}`;
  return TABS.filter((tab) => hasPermission(...tab.permissions)).map(
    ({ label, icon, path, exact }) => ({ label, icon, exact, to: base + path }),
  );
}
