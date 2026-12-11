import { Routes } from '@angular/router';
import { isLoggedGuard } from './guards/is-logged-guard';
import { permissionGuard } from './guards/permission-guard';
import { ATTENDANCE_VIEW, MEMBERSHIP_VIEW } from './models/user/permission';
import { redirectToCampaignGuard } from './guards/redirect-to-campaign-guard';
import { homeGuard } from './guards/home-guard';
import { selectCampaignGuard } from './guards/select-campaign-guard';
import { unsavedChangesGuard } from './guards/unsaved-changes-guard';

export const routes: Routes = [
  {
    // Outside the default layout and isLoggedGuard: see Signout.
    path: 'auth/signout',
    loadComponent: () => import('./pages/auth/signout/signout').then((m) => m.Signout),
  },
  {
    // Former address of the sign out page
    path: 'logout',
    redirectTo: 'auth/signout',
  },
  {
    path: '',
    canActivate: [isLoggedGuard],
    loadComponent: () => import('./layouts/default/default').then((m) => m.DefaultLayout),
    children: [
      {
        // Home page: the dashboard of the current campaign (see homeGuard).
        path: '',
        pathMatch: 'full',
        canActivate: [homeGuard],
        children: [],
      },
      {
        path: 'membership',
        canActivate: [permissionGuard(...MEMBERSHIP_VIEW), redirectToCampaignGuard],
        loadComponent: () => import('./pages/membership/home/home').then((m) => m.Home),
      },
      {
        path: 'membership/campaigns',
        canActivate: [permissionGuard(...MEMBERSHIP_VIEW)],
        loadComponent: () =>
          import('./pages/membership/campaigns/campaigns').then((m) => m.Campaigns),
      },
      {
        // Every section of the club under the campaign, for its sidebar.
        path: 'membership/campaign/:campaignId',
        canActivate: [selectCampaignGuard],
        data: { sidebar: 'membership-campaign' },
        children: [
          ...sectionRoutes(),
          {
            path: '',
            canActivate: [permissionGuard(...MEMBERSHIP_VIEW)],
            loadComponent: () =>
              import('./pages/membership/campaign/dashboard/dashboard').then(
                (m) => m.CampaignDashboard,
              ),
          },
          {
            path: 'settings',
            canActivate: [permissionGuard('membership.campaign.view')],
            loadComponent: () =>
              import('./pages/membership/campaign/settings/settings').then((m) => m.Settings),
          },
          {
            path: 'lessons',
            canActivate: [permissionGuard('membership.campaign.view')],
            children: [
              {
                path: '',
                loadComponent: () =>
                  import('./pages/membership/campaign/lessons/list/list').then((m) => m.List),
                children: [
                  {
                    path: 'new',
                    canActivate: [permissionGuard('membership.campaign.edit')],
                    loadComponent: () =>
                      import('./pages/membership/campaign/lessons/new/new').then((m) => m.New),
                  },
                ],
              },
              {
                path: ':lessonId',
                loadComponent: () =>
                  import('./pages/membership/campaign/lessons/details/details').then(
                    (m) => m.Details,
                  ),
                children: [
                  {
                    path: 'edit',
                    canActivate: [permissionGuard('membership.campaign.edit')],
                    loadComponent: () =>
                      import('./pages/membership/campaign/lessons/edit/edit').then((m) => m.Edit),
                  },
                ],
              },
            ],
          },
          {
            path: 'attendance',
            canActivate: [permissionGuard(...ATTENDANCE_VIEW)],
            canDeactivate: [unsavedChangesGuard],
            loadComponent: () =>
              import('./pages/membership/campaign/attendance/day/day').then((m) => m.Day),
          },
          {
            path: 'periods',
            canActivate: [permissionGuard('membership.campaign.view')],
            children: [
              {
                path: '',
                loadComponent: () =>
                  import('./pages/membership/campaign/periods/list/list').then((m) => m.List),
                children: [
                  {
                    path: 'new',
                    canActivate: [permissionGuard('membership.campaign.edit')],
                    loadComponent: () =>
                      import('./pages/membership/campaign/periods/new/new').then((m) => m.New),
                  },
                ],
              },

              {
                path: ':periodId',
                loadComponent: () =>
                  import('./pages/membership/campaign/periods/details/details').then(
                    (m) => m.Details,
                  ),
                children: [
                  {
                    path: 'edit',
                    canActivate: [permissionGuard('membership.campaign.edit')],
                    loadComponent: () =>
                      import('./pages/membership/campaign/periods/edit/edit').then((m) => m.Edit),
                  },
                ],
              },
            ],
          },
          {
            path: 'subscriptions',
            canActivate: [permissionGuard('membership.subscription.view')],
            children: [
              {
                path: '',
                loadComponent: () =>
                  import('./pages/membership/campaign/subscriptions/list/list').then((m) => m.List),
              },
              {
                path: 'new',
                canActivate: [permissionGuard('membership.subscription.edit')],
                loadComponent: () =>
                  import('./pages/membership/campaign/subscriptions/new/new').then((m) => m.New),
              },
              {
                path: ':subscriptionId',
                loadComponent: () =>
                  import('./pages/membership/campaign/subscriptions/details/details').then(
                    (m) => m.Details,
                  ),
              },
            ],
          },
          {
            path: 'wheels',
            canActivate: [permissionGuard('membership.campaign.view')],
            loadComponent: () =>
              import('./pages/membership/campaign/wheels/wheels').then((m) => m.Wheels),
          },
          {
            path: 'requests',
            canActivate: [permissionGuard('membership.request.view')],
            children: [
              {
                path: '',
                loadComponent: () =>
                  import('./pages/membership/campaign/requests/list/list').then((m) => m.List),
              },
              {
                path: ':requestId',
                loadComponent: () =>
                  import('./pages/membership/campaign/requests/details/details').then(
                    (m) => m.Details,
                  ),
              },
            ],
          },
        ],
      },
      {
        // The settings of the user, with their own sidebar (back to the campaign)
        path: 'settings',
        data: { sidebar: 'settings' },
        children: [
          {
            path: '',
            loadComponent: () => import('./pages/settings/home/home').then((m) => m.SettingsHome),
          },
          {
            path: 'appearance',
            loadComponent: () =>
              import('./pages/settings/appearance/appearance').then((m) => m.Appearance),
          },
        ],
      },
      {
        path: 'forbidden',
        loadComponent: () => import('./pages/forbidden/forbidden').then((m) => m.Forbidden),
      },
    ],
  },
  {
    path: 'auth/signin',
    loadComponent: () => import('./pages/auth/signin/signin').then((m) => m.Signin),
  },
  {
    // Former address of the sign in page
    path: 'signin',
    redirectTo: 'auth/signin',
  },
  {
    path: '**',
    pathMatch: 'full',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
  },
];

/**
 * The sections of the club outside the memberships, mounted under a campaign
 * (for its sidebar).
 */
function sectionRoutes(): Routes {
  return [
    {
      path: 'billing/payments',
      canActivate: [permissionGuard('billing.view')],
      loadComponent: () => import('./pages/billing/payments/list/list').then((m) => m.List),
      children: [
        {
          path: 'new',
          loadComponent: () => import('./pages/billing/payments/new/new').then((m) => m.New),
        },
        {
          path: ':id',
          loadComponent: () =>
            import('./pages/billing/payments/details/details').then((m) => m.Details),
        },
      ],
    },
    {
      path: 'event/events',
      canActivate: [permissionGuard('event.view')],
      children: [
        {
          path: '',
          loadComponent: () => import('./pages/event/events/list/list').then((m) => m.List),
        },
        {
          path: 'new',
          loadComponent: () => import('./pages/event/events/new/new').then((m) => m.New),
        },
        {
          path: ':eventId',
          loadComponent: () =>
            import('./pages/event/events/details/details').then((m) => m.Details),
          children: [
            {
              path: 'participant/:participantId',
              loadComponent: () => import('./pages/event/events/info/info').then((m) => m.Info),
            },
            {
              path: 'copy',
              loadComponent: () => import('./pages/event/events/copy/copy').then((m) => m.Copy),
            },
          ],
        },
        {
          path: ':eventId/import',
          canActivate: [permissionGuard('event.edit')],
          loadComponent: () =>
            import('./pages/event/events/import/import').then((m) => m.Import),
        },
        {
          path: ':eventId/configure',
          loadComponent: () =>
            import('./pages/event/events/configure/configure').then((m) => m.Configure),
        },
      ],
    },
    {
      path: 'users',
      canActivate: [permissionGuard('users.manage')],
      children: [
        {
          path: '',
          loadComponent: () => import('./pages/user/users/list/list').then((m) => m.List),
          children: [
            {
              path: 'new',
              loadComponent: () => import('./pages/user/users/new/new').then((m) => m.New),
            },
          ],
        },
        {
          path: ':userId',
          loadComponent: () =>
            import('./pages/user/users/details/details').then((m) => m.Details),
          children: [
            {
              path: 'edit',
              loadComponent: () => import('./pages/user/users/edit/edit').then((m) => m.Edit),
            },
          ],
        },
      ],
    },
    {
      path: 'roles',
      canActivate: [permissionGuard('roles.manage')],
      loadComponent: () => import('./pages/user/roles/list/list').then((m) => m.List),
      children: [
        {
          path: 'new',
          loadComponent: () => import('./pages/user/roles/edit/edit').then((m) => m.Edit),
        },
        {
          path: ':roleId/edit',
          loadComponent: () => import('./pages/user/roles/edit/edit').then((m) => m.Edit),
        },
      ],
    },
  ];
}
