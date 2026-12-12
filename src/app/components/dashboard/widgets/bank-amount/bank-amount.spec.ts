import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BankAmount } from './bank-amount';
import { provideTestDefaults } from '../../../../../testing/test-providers';
import { DASHBOARD_SOURCE_PARAMS } from '../../../ui/dashboard/widget-registry';

describe('BankAmount', () => {
  let fixture: ComponentFixture<BankAmount>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BankAmount],
      providers: [provideTestDefaults(), { provide: DASHBOARD_SOURCE_PARAMS, useValue: { campaign_id: 3 } }],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(BankAmount);
    fixture.componentRef.setInput('source', 'bank-amount');
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows the amount read from its source', async () => {
    http.expectOne('http://api.test/dashboards/sources/bank-amount?campaign_id=3').flush({ data: { value: 12345 } });
    await fixture.whenStable();

    expect(fixture.componentInstance.loading()).toBe(false);
    expect(fixture.componentInstance.amount()).toBe(12345);
  });
});
