import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { provideTestDefaults } from '../../../testing/test-providers';
import { DashboardLayout, DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  let service: DashboardService;
  let http: HttpTestingController;

  const layout: DashboardLayout = {
    name: 'home',
    widgets: [{ id: '1', type: 'welcome', x: 0, y: 0, cols: 2, rows: 2, settings: {} }],
    customized: false,
    catalog: [{ type: 'welcome', cols: 2, rows: 2, settings: {} }],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTestDefaults()] });
    service = TestBed.inject(DashboardService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the dashboard of the user', async () => {
    const result = firstValueFrom(service.get('home'));
    http.expectOne('http://api.test/dashboards/home').flush(layout);
    expect(await result).toEqual(layout);
  });

  it('saves only the stored fields of the widgets', async () => {
    const result = firstValueFrom(
      service.saveMine('home', [
        { id: '1', type: 'welcome', x: 2, y: 1, cols: 2, rows: 2, settings: {}, dragEnabled: true },
      ]),
    );
    const request = http.expectOne('http://api.test/dashboards/home/me');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      widgets: [{ id: '1', type: 'welcome', x: 2, y: 1, cols: 2, rows: 2, settings: {} }],
    });
    request.flush({ ...layout, customized: true });
    expect((await result).customized).toBe(true);
  });

  it('resets the dashboard of the user', async () => {
    const result = firstValueFrom(service.resetMine('home'));
    const request = http.expectOne('http://api.test/dashboards/home/me');
    expect(request.request.method).toBe('DELETE');
    request.flush(layout);
    await result;
  });

  it('reads and saves the default layout', async () => {
    const read = firstValueFrom(service.getDefault('home'));
    http.expectOne('http://api.test/dashboards/home/default').flush(layout);
    await read;

    const saved = firstValueFrom(service.saveDefault('home', layout.widgets));
    const request = http.expectOne('http://api.test/dashboards/home/default');
    expect(request.request.method).toBe('PUT');
    request.flush(layout);
    await saved;
  });
});
