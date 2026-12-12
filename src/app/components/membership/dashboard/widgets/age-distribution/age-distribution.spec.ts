import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AgeDistribution } from './age-distribution';
import { provideTestDefaults } from '../../../../../../testing/test-providers';
import { DASHBOARD_SOURCE_PARAMS } from '../../../../ui/dashboard/widget-registry';

describe('AgeDistribution', () => {
  let fixture: ComponentFixture<AgeDistribution>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgeDistribution],
      providers: [provideTestDefaults(), { provide: DASHBOARD_SOURCE_PARAMS, useValue: { campaign_id: 3 } }],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AgeDistribution);
    fixture.componentRef.setInput('source', 'subscriptions-by-age');
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows the ages of the members of the campaign', async () => {
    http.expectOne('http://api.test/dashboards/sources/subscriptions-by-age?campaign_id=3').flush({
      data: { reference_date: '2026-09-01', ages: { '8': 2, '10': 1 }, unknown: 1 },
    });
    await fixture.whenStable();

    const widget = fixture.componentInstance;
    expect(widget.loading()).toBe(false);
    expect(widget.bars()).toEqual([
      { age: 8, count: 2 },
      { age: 9, count: 0 },
      { age: 10, count: 1 },
    ]);
    expect(widget.unknown()).toBe(1);
    expect(widget.minors()).toBe(3);
  });

  it('shows an error when the source fails', async () => {
    http
      .expectOne('http://api.test/dashboards/sources/subscriptions-by-age?campaign_id=3')
      .flush({ error: 'source_unavailable' }, { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();

    expect(fixture.componentInstance.error()).toBe(true);
  });
});
