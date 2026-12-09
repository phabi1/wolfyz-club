import { InjectionToken } from '@angular/core';
import type { FormlyFieldConfig } from '@ngx-formly/core';
import { DEFAULT_WIDGET_SETTINGS } from '../../dashboard/widgets/widget-settings';

/** Widget components of a dashboard, by type (lazy loaded) */
export const DASHBOARD_WIDGETS = new InjectionToken<Record<string, () => Promise<any>>>(
  'dashboard.widgets',
);

/**
 * Forms of the settings of the widget types, by type (fresh fields at each
 * call); the types without one have no settings to edit
 */
export const DASHBOARD_WIDGET_SETTINGS = new InjectionToken<
  Record<string, () => FormlyFieldConfig[]>
>('dashboard.widget-settings', { factory: () => ({}) });

/**
 * Query parameters the widgets send to their source (e.g. the campaign of the
 * page, campaign_id), provided by the page.
 */
export const DASHBOARD_SOURCE_PARAMS = new InjectionToken<Record<string, string | number>>(
  'dashboard.source-params',
  { factory: () => ({}) },
);

/**
 * The widget types of the page and the forms of their settings; "total" (a
 * count read from a source), "weather" and "call-to-action" (a link) come with
 * every dashboard
 */
export function provideDashboardWidgets(
  widgets: Record<string, () => Promise<any>>,
  settings: Record<string, () => FormlyFieldConfig[]> = {},
) {
  const defaultWidgets = {
    total: () => import('../../dashboard/widgets/total/total').then((m) => m.Total),
    weather: () => import('../../weather/dashboard/widgets/weather/weather').then((m) => m.Weather),
    'call-to-action': () =>
      import('../../dashboard/widgets/call-to-action/call-to-action').then((m) => m.CallToAction),
  };

  return [
    {
      provide: DASHBOARD_WIDGETS,
      useValue: { ...defaultWidgets, ...widgets },
    },
    {
      provide: DASHBOARD_WIDGET_SETTINGS,
      useValue: { ...DEFAULT_WIDGET_SETTINGS, ...settings },
    },
  ];
}
