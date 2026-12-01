import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';

import { New } from './new';
import { provideTestDefaults } from '../../../../../testing/test-providers';

describe('New', () => {
  let component: New;
  let fixture: ComponentFixture<New>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [New],
      providers: [provideTestDefaults()],
    }).compileComponents();

    fixture = TestBed.createComponent(New);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
  });

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('should create', async () => {
    await render();
    expect(component).toBeTruthy();
  });

  it('should build a stepper', async () => {
    await render();
    expect(component.fields[0]?.type).toBe('stepper');
    expect(component.fields[0]?.fieldGroup?.at(-1)?.fieldGroup?.[0]?.key).toBe('payment_methods');
    expect(fixture.nativeElement.querySelector('mat-stepper')).toBeTruthy();
  });

  it('should create the event, its tickets then the participant fields', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    component.model = {
      ...component.model,
      title: 'Stage',
      event_start: '2026-12-10T10:00',
      event_end: '2026-12-10T18:00',
      tickets: [
        { id: 'new-1', title: 'Adulte', amount: 1500, participant_max: null, member_only: false },
      ],
      participant_fields: [
        {
          id: 'new-2',
          type: 'text',
          label: 'Taille',
          required: true,
          description: '',
          tickets: ['new-1'],
          options: '',
        },
      ],
      payment_methods: [
        {
          id: 'new-3',
          title: 'En 3 fois',
          type: 'credit_card_x',
          options: {
            periods: [
              { id: 'p3', date: '2027-02-01' },
              { id: 'p1', date: '2026-12-01' },
              { id: 'p2', date: '2027-01-01' },
            ],
          },
        },
        { id: 'new-4', title: 'Chèque', type: 'check' },
      ],
    };
    await render();
    expect(component.form.valid).toBe(true);

    component.onSubmit();

    const created = http.expectOne({ method: 'POST', url: 'http://api.test/event/events' });
    expect(created.request.body.payment_methods).toEqual([
      {
        id: expect.stringMatching(/^credit_card_x_[a-z0-9]+$/),
        title: 'En 3 fois',
        type: 'credit_card_x',
        options: { periods: ['2026-12-01', '2027-01-01', '2027-02-01'] },
      },
      { id: expect.stringMatching(/^check_[a-z0-9]+$/), title: 'Chèque', type: 'check' },
    ]);
    created.flush({ id: 7 });
    http
      .expectOne({ method: 'POST', url: 'http://api.test/event/events/7/tickets' })
      .flush({ id: 42 });
    const field = http.expectOne({
      method: 'POST',
      url: 'http://api.test/event/events/7/participant-fields',
    });
    expect(field.request.body.tickets).toEqual(['42']);
    field.flush({ id: 1 });
    http.verify();

    expect(navigate).toHaveBeenCalledWith(['/event/events', 7]);
  });

  it('should require a payment method when a ticket is not free', async () => {
    component.model = {
      ...component.model,
      title: 'Stage',
      event_start: '2026-12-10T10:00',
      event_end: '2026-12-10T18:00',
      tickets: [
        { id: 'new-1', title: 'Adulte', amount: 1500, participant_max: null, member_only: false },
      ],
    };
    await render();

    component.onSubmit();

    expect(component.submitError()).toBeTruthy();
    http.expectNone({ method: 'POST', url: 'http://api.test/event/events' });
  });

  it('should require at least two installments for a payment in installments', async () => {
    component.model = {
      ...component.model,
      title: 'Stage',
      event_start: '2026-12-10T10:00',
      event_end: '2026-12-10T18:00',
      payment_methods: [
        {
          id: 'new-1',
          title: 'En plusieurs fois',
          type: 'credit_card_x',
          options: { periods: [{ id: 'p1', date: '2026-12-01' }] },
        },
      ],
    };
    await render();

    component.onSubmit();

    expect(component.submitError()).toBeTruthy();
    http.expectNone({ method: 'POST', url: 'http://api.test/event/events' });
  });

  it('should refuse a field limited to tickets that were all deleted', async () => {
    component.model = {
      ...component.model,
      title: 'Stage',
      event_start: '2026-12-10T10:00',
      event_end: '2026-12-10T18:00',
      tickets: [{ id: 'new-2', title: 'Enfant', amount: 0, participant_max: null, member_only: false }],
      participant_fields: [
        {
          id: 'new-3',
          type: 'text',
          label: 'Taille',
          required: true,
          description: '',
          tickets: ['new-1'],
          options: '',
        },
      ],
    };
    await render();

    component.onSubmit();

    expect(component.submitError()).toContain('Taille');
    http.expectNone({ method: 'POST', url: 'http://api.test/event/events' });
  });

  it('should open the configure page when the event was created but not its items', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    component.model = {
      ...component.model,
      title: 'Stage',
      event_start: '2026-12-10T10:00',
      event_end: '2026-12-10T18:00',
      tickets: [{ id: 'new-1', title: 'Enfant', amount: 0, participant_max: null, member_only: false }],
    };
    await render();

    component.onSubmit();
    http.expectOne({ method: 'POST', url: 'http://api.test/event/events' }).flush({ id: 7 });
    http
      .expectOne({ method: 'POST', url: 'http://api.test/event/events/7/tickets' })
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(navigate).toHaveBeenCalledWith(['/event/events', 7, 'configure']);
    expect(component.saving()).toBe(true);
  });
});
