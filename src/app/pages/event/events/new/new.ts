import { Component, inject, OnInit, signal, TemplateRef, ViewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { FormlyFieldConfig, FormlyForm } from '@ngx-formly/core';
import { forkJoin, map, Observable, of, switchMap, tap } from 'rxjs';
import { Page } from '../../../../components/ui/page/page';
import { FieldType } from '../../../../components/ui/field-type/field-type';
import { AmountPipe } from '../../../../pipes/amount-pipe';
import { EventService } from '../../../../services/event/event.service';
import { ParticipantFieldService } from '../../../../services/event/participant-field.service';
import { SessionService } from '../../../../services/event/session.service';
import { TicketService } from '../../../../services/event/ticket.service';
import { EVENT_TYPES } from '../../../../models/event/event';
import type { Event, EventType, PaymentMethodType } from '../../../../models/event/event';
import {
  checkPaymentMethods,
  fromPaymentMethodsModel,
  PaymentMethodModel,
  paymentMethodsFields,
  paymentMethodsWarnings,
  paymentTypeLabel,
} from '../payment-methods';
import { injectSectionUrl } from '../../../../utils/route';

type SessionModel = { id: string; title: string; session_start: string; session_end: string };
type TicketModel = {
  id: string;
  title: string;
  amount: number;
  participant_max: number | null;
  member_only: boolean;
};
type ParticipantFieldModel = {
  id: string;
  type: string;
  label: string;
  required: boolean;
  description: string;
  tickets: string[];
  options: string;
};

type EventModel = {
  title: string;
  event_type: EventType;
  participant_max: number | null;
  event_start: string;
  event_end: string;
  registratable: boolean;
  registration_start: string;
  registration_end: string;
  sessions: SessionModel[];
  tickets: TicketModel[];
  participant_fields: ParticipantFieldModel[];
  payment_methods: PaymentMethodModel[];
};

@Component({
  selector: 'app-pages-event-events-new',
  imports: [
    Page,
    FormlyForm,
    ReactiveFormsModule,
    MatSnackBarModule,
    AmountPipe,
    DatePipe,
    FieldType,
  ],
  templateUrl: './new.html',
  styleUrl: './new.css',
})
export class New implements OnInit {
  readonly section = injectSectionUrl();
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly eventService = inject(EventService);
  private readonly sessionService = inject(SessionService);
  private readonly ticketService = inject(TicketService);
  private readonly participantFieldService = inject(ParticipantFieldService);

  // Static queries: the collection item templates are needed to build the fields in ngOnInit.
  @ViewChild('sessionItemTpl', { static: true }) private sessionTpl!: TemplateRef<unknown>;
  @ViewChild('ticketItemTpl', { static: true }) private ticketTpl!: TemplateRef<unknown>;
  @ViewChild('fieldItemTpl', { static: true }) private fieldTpl!: TemplateRef<unknown>;
  @ViewChild('paymentItemTpl', { static: true }) private paymentTpl!: TemplateRef<unknown>;
  @ViewChild('periodItemTpl', { static: true }) private periodTpl!: TemplateRef<unknown>;

  readonly saving = signal(false);
  readonly error = signal(false);
  /** Problem found on submit that the form validation does not cover. */
  readonly submitError = signal<string | null>(null);

  readonly form = new FormGroup({});
  fields: FormlyFieldConfig[] = [];
  model: EventModel = {
    title: '',
    event_type: 'other',
    participant_max: null,
    event_start: '',
    event_end: '',
    registratable: false,
    registration_start: '',
    registration_end: '',
    sessions: [],
    tickets: [],
    participant_fields: [],
    payment_methods: [],
  };

  ngOnInit(): void {
    this.fields = this.buildFields();
  }

  onSubmit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitError.set(
      checkPaymentMethods(this.model.payment_methods, this.model.tickets, {
        requireForPaidTickets: true,
      }) ?? this.checkParticipantFields(),
    );
    if (this.submitError()) {
      return;
    }

    this.saving.set(true);
    this.error.set(false);
    this.updateSubmitState();

    const model = this.model;
    // Set once the event exists: a later failure must not let the user
    // create it again.
    let createdId: number | null = null;
    this.eventService
      .create({
        title: model.title.trim(),
        event_type: model.event_type,
        participant_max: model.participant_max ?? 0,
        event_start: new Date(model.event_start),
        event_end: new Date(model.event_end),
        registration_start: model.registratable ? new Date(model.registration_start) : null,
        registration_end: model.registratable ? new Date(model.registration_end) : null,
        payment_methods: fromPaymentMethodsModel(this.model.payment_methods),
      } as Omit<Event, 'id'>)
      .pipe(
        tap((event) => (createdId = event.id)),
        switchMap((event) =>
          forkJoin([this.createSessions(event.id), this.createTickets(event.id)]).pipe(
            switchMap(([, ticketIds]) => this.createParticipantFields(event.id, ticketIds)),
            map(() => event),
          ),
        ),
      )
      .subscribe({
        next: (event) => this.router.navigate([this.section('/event/events'), event.id]),
        error: () => {
          if (createdId) {
            this.snackBar.open(
              $localize`:@@event.new.partialFailure:The event was created but some of its items could not be saved: check them here.`,
              $localize`:@@common.button.close:Close`,
              { duration: 10000 },
            );
            this.router.navigate([this.section('/event/events'), createdId, 'configure']);
            return;
          }
          this.saving.set(false);
          this.error.set(true);
          this.updateSubmitState();
        },
      });
  }

  get paymentWarnings(): string[] {
    // The "no payment method" warning is an error on creation.
    return this.model.payment_methods.length
      ? paymentMethodsWarnings(this.model.payment_methods, this.model.tickets)
      : [];
  }

  paymentTypeLabel(type: PaymentMethodType): string {
    return paymentTypeLabel(type);
  }

  getTicketNames(ids: string[]): string {
    return ids
      .map((id) => this.model.tickets.find((ticket) => ticket.id === id)?.title)
      .filter(Boolean)
      .join(', ');
  }

  /**
   * A field limited to tickets that were all deleted would be asked for
   * every ticket (no ticket means all of them).
   */
  private checkParticipantFields(): string | null {
    const ticketIds = new Set(this.model.tickets.map((ticket) => ticket.id));
    const orphan = this.model.participant_fields.find(
      (field) => field.tickets?.length && !field.tickets.some((id) => ticketIds.has(id)),
    );
    return orphan
      ? $localize`:@@event.new.orphanField:The field "${orphan.label}:label:" is limited to tickets that no longer exist: choose its tickets again.`
      : null;
  }

  private createSessions(eventId: number): Observable<unknown> {
    if (!this.model.sessions.length) {
      return of([]);
    }
    return forkJoin(
      this.model.sessions.map((session) =>
        this.sessionService.create(eventId, {
          title: session.title ?? '',
          session_start: new Date(session.session_start),
          session_end: new Date(session.session_end),
        }),
      ),
    );
  }

  /** Creates the tickets and returns the map temporary id => created id. */
  private createTickets(eventId: number): Observable<Map<string, string>> {
    const tickets = this.model.tickets;
    if (!tickets.length) {
      return of(new Map());
    }
    return forkJoin(
      tickets.map((ticket, index) =>
        this.ticketService.create(eventId, {
          title: ticket.title,
          amount: ticket.amount ?? 0,
          participant_max: ticket.participant_max ?? 0,
          member_only: !!ticket.member_only,
          weight: index,
        }),
      ),
    ).pipe(
      map(
        (created) =>
          new Map(tickets.map((ticket, index) => [ticket.id, String(created[index].id)])),
      ),
    );
  }

  private createParticipantFields(
    eventId: number,
    ticketIds: Map<string, string>,
  ): Observable<unknown> {
    const fields = this.model.participant_fields;
    if (!fields.length) {
      return of([]);
    }
    return forkJoin(
      fields.map((field, index) =>
        this.participantFieldService.create(eventId, {
          label: field.label,
          type: field.type,
          required: !!field.required,
          description: field.description ?? '',
          options: field.options as any,
          tickets: (field.tickets ?? [])
            .map((id) => ticketIds.get(id))
            .filter((id): id is string => !!id),
          weight: index,
        }),
      ),
    );
  }

  private updateSubmitState(): void {
    const stepper = this.fields[0];
    if (stepper?.props) {
      stepper.props['submitDisabled'] = this.saving();
    }
  }

  private buildFields(): FormlyFieldConfig[] {
    return [
      {
        type: 'stepper',
        props: {
          submitText: $localize`:@@event.new.submit:Create event`,
        },
        fieldGroup: [
          {
            props: { label: $localize`:@@event.new.step.general:General` },
            fieldGroup: [
              {
                key: 'title',
                type: 'input',
                props: {
                  label: $localize`:@@event.form.title:Title`,
                  required: true,
                  maxLength: 255,
                },
              },
              {
                key: 'event_type',
                type: 'select',
                defaultValue: 'other',
                props: {
                  label: $localize`:@@event.form.eventType:Type`,
                  required: true,
                  options: EVENT_TYPES,
                },
              },
              {
                key: 'participant_max',
                type: 'input',
                props: {
                  type: 'number',
                  min: 0,
                  label: $localize`:@@event.form.participantMax:Maximum number of participants`,
                  description: $localize`:@@event.form.participantMaxHint:Leave empty or 0 for no limit`,
                },
              },
            ],
          },
          {
            props: { label: $localize`:@@event.new.step.dates:Dates` },
            fieldGroup: [
              {
                fieldGroupClassName: 'grid grid-cols-1 md:grid-cols-2 gap-4',
                fieldGroup: [
                  {
                    key: 'event_start',
                    type: 'input',
                    hooks: { onInit: revalidate('event_end') },
                    props: {
                      type: 'datetime-local',
                      label: $localize`:@@event.form.eventStart:Start`,
                      required: true,
                    },
                  },
                  {
                    key: 'event_end',
                    type: 'input',
                    props: {
                      type: 'datetime-local',
                      label: $localize`:@@event.form.eventEnd:End`,
                      required: true,
                    },
                    validators: {
                      afterStart: {
                        expression: (_: unknown, field: FormlyFieldConfig) =>
                          isAfter(field.model?.event_start, field.formControl?.value),
                        message: $localize`:@@event.form.endBeforeStart:The end must be after the start`,
                      },
                    },
                  },
                ],
              },
              {
                key: 'registratable',
                type: 'toggle',
                props: { label: $localize`:@@event.form.registratable:Open registrations` },
                wrappers: [],
                className: 'block pb-4',
              },
              {
                fieldGroupClassName: 'grid grid-cols-1 md:grid-cols-2 gap-4',
                hideExpression: (model: EventModel) => !model.registratable,
                fieldGroup: [
                  {
                    key: 'registration_start',
                    type: 'input',
                    hooks: { onInit: revalidate('registration_end') },
                    props: {
                      type: 'datetime-local',
                      label: $localize`:@@event.form.registrationStart:Registration start`,
                      required: true,
                    },
                  },
                  {
                    key: 'registration_end',
                    type: 'input',
                    props: {
                      type: 'datetime-local',
                      label: $localize`:@@event.form.registrationEnd:Registration end`,
                      required: true,
                    },
                    validators: {
                      afterStart: {
                        expression: (_: unknown, field: FormlyFieldConfig) =>
                          isAfter(field.model?.registration_start, field.formControl?.value),
                        message: $localize`:@@event.form.endBeforeStart:The end must be after the start`,
                      },
                    },
                  },
                ],
              },
            ],
          },
          {
            props: {
              label: $localize`:@@event.new.step.sessions:Sessions`,
              description: $localize`:@@event.new.step.sessionsHint:Optional: time slots of the event.`,
            },
            fieldGroup: [
              {
                key: 'sessions',
                type: 'collection',
                props: {
                  label: $localize`:@@event.new.step.sessions:Sessions`,
                  itemTpl: this.sessionTpl,
                },
                fieldArray: {
                  fieldGroup: [
                    {
                      key: 'title',
                      type: 'input',
                      props: { label: $localize`:@@event.form.title:Title` },
                    },
                    {
                      key: 'session_start',
                      type: 'input',
                      props: {
                        type: 'datetime-local',
                        label: $localize`:@@event.form.eventStart:Start`,
                        required: true,
                      },
                    },
                    {
                      key: 'session_end',
                      type: 'input',
                      props: {
                        type: 'datetime-local',
                        label: $localize`:@@event.form.eventEnd:End`,
                        required: true,
                      },
                    },
                  ],
                },
              },
            ],
          },
          {
            props: { label: $localize`:@@event.new.step.tickets:Tickets` },
            fieldGroup: [
              {
                key: 'tickets',
                type: 'collection',
                props: {
                  label: $localize`:@@event.new.step.tickets:Tickets`,
                  itemTpl: this.ticketTpl,
                },
                fieldArray: {
                  fieldGroup: [
                    {
                      key: 'title',
                      type: 'input',
                      props: { label: $localize`:@@event.form.title:Title`, required: true },
                    },
                    {
                      key: 'amount',
                      type: 'amount',
                      defaultValue: 0,
                      props: { label: $localize`:@@event.form.amount:Amount`, required: true },
                    },
                    {
                      key: 'participant_max',
                      type: 'input',
                      props: {
                        type: 'number',
                        min: 0,
                        label: $localize`:@@event.form.participantMax:Maximum number of participants`,
                      },
                    },
                    {
                      key: 'member_only',
                      type: 'toggle',
                      defaultValue: false,
                      props: { label: $localize`:@@event.form.memberOnly:Members only` },
                    },
                  ],
                },
              },
            ],
          },
          {
            props: {
              label: $localize`:@@event.new.step.participant:Participant`,
              description: $localize`:@@event.new.step.participantHint:Information asked to each participant during registration.`,
            },
            fieldGroup: [
              {
                key: 'participant_fields',
                type: 'collection',
                props: {
                  label: $localize`:@@event.new.step.participantFields:Fields`,
                  itemTpl: this.fieldTpl,
                },
                fieldArray: {
                  fieldGroup: [
                    {
                      key: 'type',
                      type: 'select',
                      props: {
                        label: $localize`:@@event.form.fieldType:Field type`,
                        required: true,
                        options: [
                          { label: $localize`:@@event.fieldType.text:Text`, value: 'text' },
                          { label: $localize`:@@event.fieldType.number:Number`, value: 'number' },
                          { label: $localize`:@@event.fieldType.email:Email`, value: 'email' },
                          { label: $localize`:@@event.fieldType.date:Date`, value: 'date' },
                          { label: $localize`:@@event.fieldType.address:Address`, value: 'address' },
                          { label: $localize`:@@event.fieldType.boolean:Checkbox`, value: 'boolean' },
                          { label: $localize`:@@event.fieldType.phone:Phone`, value: 'phone' },
                          { label: $localize`:@@event.fieldType.file:File`, value: 'file' },
                          { label: $localize`:@@event.fieldType.options:Options`, value: 'options' },
                        ],
                      },
                    },
                    {
                      key: 'label',
                      type: 'input',
                      props: { label: $localize`:@@event.form.fieldLabel:Label`, required: true },
                    },
                    {
                      key: 'required',
                      type: 'toggle',
                      defaultValue: false,
                      props: { label: $localize`:@@event.form.fieldRequired:Required` },
                      wrappers: [],
                      className: 'block pb-4',
                    },
                    {
                      key: 'description',
                      type: 'textarea',
                      props: { label: $localize`:@@event.form.fieldDescription:Description` },
                    },
                    {
                      key: 'tickets',
                      type: 'multicheckbox',
                      defaultValue: [],
                      props: {
                        label: $localize`:@@event.form.fieldTickets:Tickets (none = all tickets)`,
                        type: 'array',
                        options: [],
                      },
                      hooks: {
                        onInit: (field) => {
                          field.props!.options = this.model.tickets.map((ticket) => ({
                            label: ticket.title,
                            value: ticket.id,
                          }));
                        },
                      },
                    },
                    {
                      key: 'options',
                      type: 'input',
                      props: {
                        label: $localize`:@@event.form.fieldOptions:Options (comma separated)`,
                        required: true,
                      },
                      hideExpression: (model: ParticipantFieldModel) => model?.type !== 'options',
                    },
                  ],
                },
              },
            ],
          },
          {
            props: {
              label: $localize`:@@event.new.step.payment:Payment`,
              description: $localize`:@@event.new.step.paymentHint:Payment methods offered at registration. At least one is required when a ticket is not free.`,
            },
            fieldGroup: paymentMethodsFields({ item: this.paymentTpl, period: this.periodTpl }),
          },
        ],
      },
    ];
  }
}

function isAfter(start: string | undefined, end: string | undefined): boolean {
  if (!start || !end) {
    return true;
  }
  return new Date(end).getTime() > new Date(start).getTime();
}

/** Re-validates a sibling field when the value of the hooked field changes. */
function revalidate(siblingKey: string) {
  return (field: FormlyFieldConfig) =>
    field.formControl!.valueChanges.pipe(
      tap(() => field.form?.get(siblingKey)?.updateValueAndValidity()),
    );
}
