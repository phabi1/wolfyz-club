import { TestBed } from '@angular/core/testing';

import { CallToAction } from '../../dashboard/widgets/call-to-action/call-to-action';
import { Total } from '../../dashboard/widgets/total/total';
import {
  DASHBOARD_SOURCE_PARAMS,
  DASHBOARD_WIDGETS,
  provideDashboardWidgets,
} from './widget-registry';

describe('provideDashboardWidgets', () => {
  it('provides the widgets of the page and the "total" type under DASHBOARD_WIDGETS', async () => {
    const stats = () => Promise.resolve(class {});

    TestBed.configureTestingModule({ providers: [provideDashboardWidgets({ stats })] });

    const widgets = TestBed.inject(DASHBOARD_WIDGETS);
    expect(Object.keys(widgets)).toEqual(['total', 'weather', 'call-to-action', 'stats']);
    expect(widgets['stats']).toBe(stats);
    expect(await widgets['total']()).toBe(Total);
    expect(await widgets['call-to-action']()).toBe(CallToAction);
  });

  it('sends no source parameter unless the page provides some', () => {
    TestBed.configureTestingModule({});
    expect(TestBed.inject(DASHBOARD_SOURCE_PARAMS)).toEqual({});
  });
});
