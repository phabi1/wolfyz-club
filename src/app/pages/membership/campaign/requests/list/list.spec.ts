import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { List } from './list';
import { provideTestDefaults } from '../../../../../../testing/test-providers';

describe('List', () => {
  let component: List;
  let fixture: ComponentFixture<List>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [List],
      providers: [provideTestDefaults()],
    }).compileComponents();

    fixture = TestBed.createComponent(List);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('List from a link with filters (e.g. a dashboard total)', () => {
  it('loads the requests filtered as the url says', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideTestDefaults(),
        provideRouter([{ path: 'membership/campaign/:campaignId/requests', component: List }]),
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/membership/campaign/3/requests?filters=status:paid', List);

    const url = 'http://api.test/membership/campaigns/3/requests';
    const request = http.expectOne((req) => req.url === url && req.params.get('size') !== '1');
    expect(request.request.params.get('filters')).toBe('status:eq:paid');
    request.flush({ items: [], total: 0 });
    expect(TestBed.inject(Router).url).toContain('filters=status:paid');
  });

  it('counts the requests of each status tab, whatever the status filter', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideTestDefaults(),
        provideRouter([{ path: 'membership/campaign/:campaignId/requests', component: List }]),
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();

    const list = await harness.navigateByUrl(
      '/membership/campaign/3/requests?filters=status:paid;id:gte:5',
      List,
    );

    const url = 'http://api.test/membership/campaigns/3/requests';
    http.expectOne((req) => req.url === url && req.params.get('size') !== '1').flush({ items: [], total: 0 });
    const counts = http.match((req) => req.url === url && req.params.get('size') === '1');
    expect(counts.map((req) => req.request.params.get('filters'))).toEqual([
      'id:gte:5',
      'id:gte:5;status:eq:pending',
      'id:gte:5;status:eq:approved',
      'id:gte:5;status:eq:paid',
      'id:gte:5;status:eq:rejected',
      'id:gte:5;status:eq:cancelled',
    ]);
    counts.forEach((req, i) => req.flush({ items: [], total: 10 + i }));
    await harness.fixture.whenStable();

    const tabs = list.store.tabs();
    expect(tabs.filter).toBe('status');
    expect(tabs.items.map((tab) => tab.count)).toEqual([10, 11, 12, 13, 14, 15]);
  });
});
