import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StatusHistory } from './status-history';

describe('StatusHistory', () => {
  let component: StatusHistory;
  let fixture: ComponentFixture<StatusHistory>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatusHistory],
    }).compileComponents();

    fixture = TestBed.createComponent(StatusHistory);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  function entries(): string[] {
    const articles: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('article'));
    return articles.map((article) =>
      Array.from(article.querySelectorAll(':scope > div > div'))
        .map((line) => line.textContent?.replace(/\s+/g, ' ').trim())
        .join(' '),
    );
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the statuses logged by the API, latest first', async () => {
    fixture.componentRef.setInput('history', [
      { status: 'pending', changed_by: { display_name: 'Alice' } },
      { status: 'approved', changed_by: { display_name: 'Bob' } },
      { status: 'payment_resent', changed_by: { display_name: 'Bob' } },
      { status: 'cancelled', changed_by: { display_name: 'Carol' } },
    ]);
    await fixture.whenStable();

    expect(entries()).toEqual([
      'Canceled Request canceled by Carol',
      'Payment link sent again Payment link sent again by Bob',
      'Approved Request approved by Bob',
      'Pending Request created by Alice',
    ]);
  });

  it('does not reverse the given history in place', async () => {
    const history = [{ status: 'pending' }, { status: 'approved' }];
    fixture.componentRef.setInput('history', history);
    await fixture.whenStable();
    await fixture.whenStable();

    expect(history.map((item) => item.status)).toEqual(['pending', 'approved']);
  });

  it('shows the status of an unknown entry', async () => {
    fixture.componentRef.setInput('history', [{ status: 'something_new' }]);
    await fixture.whenStable();

    expect(entries()).toEqual(['Unknown action something_new']);
  });
});
