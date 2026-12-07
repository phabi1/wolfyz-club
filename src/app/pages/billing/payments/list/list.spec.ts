import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { List } from './list';
import { provideTestDefaults } from '../../../../../testing/test-providers';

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

  it('shows the type of each payment as a coloured badge', async () => {
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne((req) => req.method === 'GET' && req.url.endsWith('/billing/payments'))
      .flush({
        items: [
          { id: 1, type: 'credit', amount: 1500, payer_firstname: 'Ada', payer_lastname: 'L' },
          { id: 2, type: 'debit', amount: 500, payer_firstname: 'Alan', payer_lastname: 'T' },
        ],
        total: 2,
      });

    const badges = () =>
      (Array.from(fixture.nativeElement.querySelectorAll('app-ui-badge')) as HTMLElement[]).map((badge) => [
        badge.textContent?.trim(),
        badge.className.includes('bg-green-500') ? 'green' : badge.className.includes('bg-red-500') ? 'red' : 'other',
      ]);
    // The cells are loaded lazily.
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(badges()).toHaveLength(2);
    });
    expect(badges()).toEqual([
      ['Credit', 'green'],
      ['Debit', 'red'],
    ]);
  });
});
