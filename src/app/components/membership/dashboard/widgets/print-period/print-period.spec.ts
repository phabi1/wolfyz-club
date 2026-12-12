import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PrintPeriod } from './print-period';
import { provideTestDefaults } from '../../../../../../testing/test-providers';
import { DASHBOARD_SOURCE_PARAMS } from '../../../../ui/dashboard/widget-registry';

describe('PrintPeriod', () => {
  let fixture: ComponentFixture<PrintPeriod>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PrintPeriod],
      providers: [provideTestDefaults(), { provide: DASHBOARD_SOURCE_PARAMS, useValue: { campaign_id: 3 } }],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PrintPeriod);
    fixture.componentRef.setInput('source', 'get-periods-for-print');
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('lists the periods of the campaign of the page and prints the chosen one for it', async () => {
    http.expectOne('http://api.test/dashboards/sources/get-periods-for-print?campaign_id=3').flush({
      data: { periods: [{ id: 7, title: 'Trimestre 1' }] },
    });
    await fixture.whenStable();
    expect(fixture.componentInstance.periods()).toEqual([{ value: 7, label: 'Trimestre 1' }]);

    fixture.componentInstance.onPeriodChange({ value: 7 });
    fixture.componentInstance.print();

    const request = http.expectOne('http://api.test/membership/campaigns/3/periods/7/print');
    expect(request.request.method).toBe('POST');
  });
});
