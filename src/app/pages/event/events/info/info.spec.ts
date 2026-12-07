import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

import { Info } from './info';
import { provideTestDefaults } from '../../../../../testing/test-providers';
import { ConfirmDialogService } from '../../../../services/ui/confirm-dialog.service';

describe('Info', () => {
  let component: Info;
  let fixture: ComponentFixture<Info>;
  let http: HttpTestingController;
  let confirm: ReturnType<typeof vi.fn>;

  const participant = (checkout: Record<string, unknown>) => ({
    id: 3,
    firstname: 'Ada',
    lastname: 'Lovelace',
    fields: {},
    ticket: { id: 1, title: 'Adulte' },
    checkout: {
      seller_firstname: 'Grace',
      seller_lastname: 'HOPPER',
      seller_email: 'grace@example.test',
      seller_phone: '+33700000000',
      ...checkout,
    },
  });

  /** The other participants of the registration, besides Ada (id 3). */
  async function load(
    checkout: Record<string, unknown>,
    others: Record<string, unknown>[] = [],
    status = 'active',
  ): Promise<void> {
    const ada = { ...participant(checkout), status };
    http.expectOne('http://api.test/event/events/7/participants/3').flush(ada);
    http
      .expectOne((req) => req.url === 'http://api.test/event/events/7/participant-fields')
      .flush({ items: [], total: 0 });
    if (checkout['id']) {
      const req = http.expectOne((r) => r.url === 'http://api.test/event/events/7/participants');
      expect(req.request.params.get('filters')).toBe(`checkout_id:eq:${checkout['id']}`);
      req.flush({ items: [ada, ...others], total: others.length + 1 });
    }
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const buttonWithText = (text: string) =>
    (Array.from(document.querySelectorAll('button')) as HTMLButtonElement[]).find(
      (button) => button.textContent?.trim() === text,
    );

  const checkboxOf = (name: string) =>
    (Array.from(document.querySelectorAll('mat-checkbox')) as HTMLElement[])
      .find((checkbox) => checkbox.textContent?.includes(name))
      ?.querySelector('input') as HTMLInputElement | undefined;

  const markAsPaidButton = () =>
    (Array.from(document.querySelectorAll('button')) as HTMLButtonElement[]).find(
      (button) => button.textContent?.trim() === 'Mark as paid',
    );

  beforeEach(async () => {
    confirm = vi.fn(() => of(true));
    await TestBed.configureTestingModule({
      imports: [Info],
      providers: [
        provideTestDefaults(),
        { provide: ConfirmDialogService, useValue: { confirm } },
        {
          provide: ActivatedRoute,
          useValue: {
            params: of({ participantId: '3' }),
            snapshot: { params: { participantId: '3' } },
            parent: { params: of({ eventId: '7' }), snapshot: { params: { eventId: '7' } } },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Info);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => TestBed.inject(MatDialog).closeAll());

  it('should create', async () => {
    await load({ id: 12, status: 'paid', amount: 1500 });
    expect(component).toBeTruthy();
  });

  it('shows the payer of the registration', async () => {
    await load({ id: 12, status: 'paid', amount: 1500 });
    const text = document.body.textContent ?? '';
    expect(text).toContain('Grace');
    expect(text).toContain('HOPPER');
    expect(text).toContain('grace@example.test');
    expect(text).toContain('+33700000000');
  });

  it('marks a pending registration as paid', async () => {
    await load({
      id: 12,
      status: 'pending',
      amount: 1500,
      meta: { payment_method: { id: 'check_1', type: 'check', title: 'Chèque' } },
    });
    expect(document.body.textContent).toContain('Chèque');
    expect(document.body.textContent).toContain('EVT-12');

    markAsPaidButton()!.click();

    expect(confirm).toHaveBeenCalled();
    expect(confirm.mock.calls[0][0].message).toContain('of Grace HOPPER as paid');
    http
      .expectOne({ method: 'POST', url: 'http://api.test/event/events/7/checkouts/12/paid' })
      .flush({ success: true });
    // Reloaded to show the new status.
    await load({ id: 12, status: 'paid', amount: 1500 });
    expect(markAsPaidButton()).toBeUndefined();
  });

  it('does nothing when the confirmation is cancelled', async () => {
    confirm.mockReturnValue(of(false));
    await load({ id: 12, status: 'pending', amount: 1500 });

    markAsPaidButton()!.click();

    http.expectNone({ method: 'POST', url: 'http://api.test/event/events/7/checkouts/12/paid' });
  });

  it('has no button for a paid registration', async () => {
    await load({ id: 12, status: 'paid', amount: 1500 });
    expect(markAsPaidButton()).toBeUndefined();
    expect(component.canMarkAsPaid()).toBe(false);
  });

  it('has no button for a free registration', async () => {
    await load({ id: 12, status: 'pending', amount: 0 });
    expect(component.canMarkAsPaid()).toBe(false);
  });

  it('cancels the participant of a registration of one', async () => {
    await load({ id: 12, status: 'paid', amount: 1500 });

    buttonWithText('Cancel participant')!.click();

    expect(confirm.mock.calls[0][0].message).toContain('Cancel Ada Lovelace?');
    expect(confirm.mock.calls[0][0].message).toContain('the registration will be cancelled');
    const req = http.expectOne({
      method: 'POST',
      url: 'http://api.test/event/events/7/checkouts/12/cancel',
    });
    expect(req.request.body).toEqual({ participant_ids: [3] });
    req.flush({ success: true });
    // Reloaded to show the new status.
    await load({ id: 12, status: 'cancelled', amount: 1500 }, [], 'cancelled');
    expect(document.body.textContent).toContain('Cancelled');
    expect(buttonWithText('Cancel participant')).toBeUndefined();
  });

  it('cancels several participants of the registration at once', async () => {
    await load({ id: 12, status: 'paid', amount: 3000 }, [
      { id: 4, firstname: 'Alan', lastname: 'Turing', status: 'active' },
      { id: 5, firstname: 'Edsger', lastname: 'Dijkstra', status: 'active' },
      { id: 6, firstname: 'Barbara', lastname: 'Liskov', status: 'cancelled' },
    ]);

    // The opened participant is selected; a cancelled one cannot be.
    expect(checkboxOf('Ada')!.checked).toBe(true);
    expect(checkboxOf('Alan')!.checked).toBe(false);
    expect(checkboxOf('Barbara')).toBeUndefined();

    checkboxOf('Alan')!.click();
    fixture.detectChanges();
    buttonWithText('Cancel selected participants')!.click();

    expect(confirm.mock.calls[0][0].message).toContain('Cancel Ada Lovelace, Alan Turing?');
    expect(confirm.mock.calls[0][0].message).not.toContain('the registration will be cancelled');
    const req = http.expectOne({
      method: 'POST',
      url: 'http://api.test/event/events/7/checkouts/12/cancel',
    });
    expect(req.request.body).toEqual({ participant_ids: [3, 4] });
  });

  it('cannot cancel without a selected participant', async () => {
    await load({ id: 12, status: 'paid', amount: 3000 }, [
      { id: 4, firstname: 'Alan', lastname: 'Turing', status: 'active' },
    ]);

    checkboxOf('Ada')!.click();
    fixture.detectChanges();

    expect(buttonWithText('Cancel selected participants')!.disabled).toBe(true);
  });

  it('cancels nothing when the confirmation is declined', async () => {
    confirm.mockReturnValue(of(false));
    await load({ id: 12, status: 'paid', amount: 1500 });

    buttonWithText('Cancel participant')!.click();

    http.expectNone({ method: 'POST', url: 'http://api.test/event/events/7/checkouts/12/cancel' });
  });

  it('shows the status of the participant and of the registration as badges', async () => {
    await load({ id: 12, status: 'pending', amount: 1500 });

    const badges = (Array.from(document.querySelectorAll('app-ui-badge')) as HTMLElement[]).map((badge) =>
      badge.textContent?.trim(),
    );
    expect(badges).toEqual(['Active', 'Pending payment']);
  });
});
