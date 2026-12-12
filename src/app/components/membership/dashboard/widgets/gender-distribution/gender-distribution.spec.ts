import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GenderDistribution } from './gender-distribution';
import { provideTestDefaults } from '../../../../../../testing/test-providers';
import { DASHBOARD_SOURCE_PARAMS } from '../../../../ui/dashboard/widget-registry';

describe('GenderDistribution', () => {
  let fixture: ComponentFixture<GenderDistribution>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GenderDistribution],
      providers: [provideTestDefaults(), { provide: DASHBOARD_SOURCE_PARAMS, useValue: { campaign_id: 3 } }],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(GenderDistribution);
    fixture.componentRef.setInput('source', 'subscriptions-by-gender');
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('counts the members of the campaign by gender', async () => {
    http.expectOne('http://api.test/dashboards/sources/subscriptions-by-gender?campaign_id=3').flush({
      data: { counts: { male: 4, female: 6, other: 0 } },
    });
    await fixture.whenStable();

    expect(fixture.componentInstance.loading()).toBe(false);
    expect(fixture.componentInstance.total()).toBe(10);
  });
});
