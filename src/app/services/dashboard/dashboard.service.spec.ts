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
    widgets: [
      { id: '1', preset: 'welcome', type: 'welcome', x: 0, y: 0, cols: 2, rows: 2, settings: {} },
    ],
    customized: false,
    catalog: [{ preset: 'welcome', type: 'welcome', cols: 2, rows: 2, settings: {} }],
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

  it('saves only the stored fields of the widgets: the preset, not its type', async () => {
    const result = firstValueFrom(
      service.saveMine('home', [
        {
          id: '1',
          preset: 'welcome',
          type: 'welcome',
          x: 2,
          y: 1,
          cols: 2,
          rows: 2,
          settings: { a: 1 },
          dragEnabled: true,
        },
      ]),
    );
    const request = http.expectOne('http://api.test/dashboards/home/me');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      widgets: [{ id: '1', preset: 'welcome', x: 2, y: 1, cols: 2, rows: 2, settings: { a: 1 } }],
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

  it('reads a source with the parameters of the page', async () => {
    const result = firstValueFrom(
      service.source<{ value: number }>('total-lessons', { campaign_id: 3 }),
    );
    http
      .expectOne('http://api.test/dashboards/sources/total-lessons?campaign_id=3')
      .flush({ data: { value: 12 } });
    expect((await result).data.value).toBe(12);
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
