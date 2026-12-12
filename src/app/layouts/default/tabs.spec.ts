import { campaignTabs } from './tabs';
import type { Permission } from '../../models/user/permission';

describe('campaignTabs', () => {
  const allowing =
    (...granted: Permission[]) =>
    (...anyOf: Permission[]) =>
      anyOf.some((permission) => granted.includes(permission));

  it('gives no tab without a campaign', () => {
    expect(campaignTabs(null, () => true)).toEqual([]);
  });

  it('links the sections of the campaign', () => {
    expect(campaignTabs('7', () => true).map((tab) => tab.to)).toEqual([
      '/membership/campaign/7',
      '/membership/campaign/7/subscriptions',
      '/membership/campaign/7/attendance',
      '/membership/campaign/7/lessons',
    ]);
  });

  it('keeps the tabs the permissions open', () => {
    // A teacher: the dashboard and the attendance
    const tabs = campaignTabs('7', allowing('membership.attendance.edit'));
    expect(tabs.map((tab) => tab.to)).toEqual([
      '/membership/campaign/7',
      '/membership/campaign/7/attendance',
    ]);
  });
});
