/** Permissions defined by the auth server (App\User\Role\Permissions). */
export type Permission =
  | 'users.manage'
  | 'roles.manage'
  | 'users.impersonate'
  | 'billing.view'
  | 'billing.edit'
  | 'membership.campaign.view'
  | 'membership.campaign.edit'
  | 'membership.request.view'
  | 'membership.request.edit'
  | 'membership.subscription.view'
  | 'membership.subscription.edit'
  | 'membership.attendance.view'
  | 'membership.attendance.edit'
  | 'membership.registration'
  | 'event.registration'
  | 'event.view'
  | 'event.edit'
  | 'dashboard.edit';

/** Translated labels; permissions unknown to the club fall back to the API description. */
export const PERMISSION_LABELS: Record<Permission, string> = {
  'users.manage': $localize`:@@permission.users.manage:Manage users`,
  'roles.manage': $localize`:@@permission.roles.manage:Manage roles`,
  'users.impersonate': $localize`:@@permission.users.impersonate:Sign in as another user`,
  'billing.view': $localize`:@@permission.billing.view:View billing`,
  'billing.edit': $localize`:@@permission.billing.edit:Edit billing`,
  'membership.campaign.view': $localize`:@@permission.membership.campaign.view:View membership campaigns`,
  'membership.campaign.edit': $localize`:@@permission.membership.campaign.edit:Edit membership campaigns`,
  'membership.request.view': $localize`:@@permission.membership.request.view:View membership requests`,
  'membership.request.edit': $localize`:@@permission.membership.request.edit:Process membership requests`,
  'membership.subscription.view': $localize`:@@permission.membership.subscription.view:View members`,
  'membership.subscription.edit': $localize`:@@permission.membership.subscription.edit:Edit members`,
  'membership.attendance.view': $localize`:@@permission.membership.attendance.view:View the attendance of the lessons`,
  'membership.attendance.edit': $localize`:@@permission.membership.attendance.edit:Take the attendance of the lessons they teach`,
  'membership.registration': $localize`:@@permission.membership.registration:Use the membership registration form (website)`,
  'event.registration': $localize`:@@permission.event.registration:Use the event registration form (website)`,
  'event.view': $localize`:@@permission.event.view:View events`,
  'event.edit': $localize`:@@permission.event.edit:Edit events`,
  'dashboard.edit': $localize`:@@permission.dashboard.edit:Edit the default dashboards`,
};

/** Any of them gives access to the membership section (campaign dashboard). */
export const MEMBERSHIP_VIEW: Permission[] = [
  'membership.campaign.view',
  'membership.request.view',
  'membership.subscription.view',
  'membership.attendance.view',
  'membership.attendance.edit',
];

/** Access to the attendance register of the lessons (the managers of the campaign included). */
export const ATTENDANCE_VIEW: Permission[] = [
  'membership.attendance.view',
  'membership.attendance.edit',
  'membership.campaign.edit',
];

/** Taking the attendance of the lessons. */
export const ATTENDANCE_EDIT: Permission[] = ['membership.attendance.edit', 'membership.campaign.edit'];

export function permissionLabel(id: string, fallback?: string): string {
  return PERMISSION_LABELS[id as Permission] ?? fallback ?? id;
}
