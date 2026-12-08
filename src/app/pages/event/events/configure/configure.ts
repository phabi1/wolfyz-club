import { AfterViewInit, Component, effect, inject, signal, TemplateRef, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormGroup, FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { Dispatcher } from '@ngrx/signals/events';
import { FormlyFieldConfig, FormlyForm } from '@ngx-formly/core';
import { Page } from '../../../../components/ui/page/page';
import { AmountPipe } from '../../../../pipes/amount-pipe';
import {
  eventEventConfigureEvents,
  eventEventConfigureStore,
} from '../../../../stores/event/events/configure';
import { toDate, toInput } from '../../../../utils/date';
import { FieldType } from '../../../../components/ui/field-type/field-type';
import { EVENT_TYPES } from '../../../../models/event/event';
import type { EventType, PaymentMethodType } from '../../../../models/event/event';
import {
  checkPaymentMethods,
  fromPaymentMethodsModel,
  PaymentMethodModel,
  paymentMethodsFields,
  paymentMethodsWarnings,
  paymentTypeLabel,
  toPaymentMethodsModel,
} from '../payment-methods';
import { injectSectionUrl } from '../../../../utils/route';

type EventModel = {
  title: string;
  event_type: EventType;
  event_start: string;
  event_end: string;
  registratable: boolean;
  registration_start: string;
  registration_end: string;
  participant_max: number;
  tickets: any[];
  participant_fields: any[];
  sessions: any[];
  payment_methods: PaymentMethodModel[];
};

@Component({
  selector: 'app-configure',
  imports: [Page, FormlyForm, FormsModule, MatButtonModule, AmountPipe, DatePipe, FieldType],
  providers: [eventEventConfigureStore],
  templateUrl: './configure.html',
  styleUrl: './configure.css',
})
export class Configure implements AfterViewInit {
  readonly section = injectSectionUrl();
  public readonly store = inject(eventEventConfigureStore);
  private readonly dispatcher = inject(Dispatcher);
  public readonly ticketTpl = viewChild<TemplateRef<any>>('ticketItemTpl');
  public readonly fieldTpl = viewChild<TemplateRef<any>>('fieldItemTpl');
  public readonly sessionTpl = viewChild<TemplateRef<any>>('sessionItemTpl');
  public readonly paymentTpl = viewChild.required<TemplateRef<unknown>>('paymentItemTpl');
  public readonly periodTpl = viewChild.required<TemplateRef<unknown>>('periodItemTpl');
  /** Payment tab problem found on submit (see checkPaymentMethods). */
  public readonly paymentError = signal<string | null>(null);
  public readonly form = new FormGroup({});
  public fields: FormlyFieldConfig[] = [];
  public model: EventModel = {
    title: '',
    event_type: 'other',
    event_start: '',
    event_end: '',
    registratable: false,
    registration_start: '',
    registration_end: '',
    participant_max: 0,
    tickets: [],
    participant_fields: [],
    sessions: [],
    payment_methods: [],
  };

  constructor() {
    effect(() => {
      const item = this.store.item();
      this.model = {
        title: item.title ?? '',
        event_type: item.event_type ?? 'other',
        event_start: item.event_start ? toInput(item.event_start) : '',
        event_end: item.event_end ? toInput(item.event_end) : '',
        registratable: item.registration_start !== null || item.registration_end !== null,
        registration_start: item.registration_start ? toInput(item.registration_start) : '',
        registration_end: item.registration_end ? toInput(item.registration_end) : '',
        participant_max: item.participant_max ?? 0,
        tickets: item.tickets
          ? item.tickets.map((ticket) => ({ ...ticket, id: ticket.id.toString() }))
          : [],
        participant_fields: item.participant_fields
          ? item.participant_fields.map((field) => ({
              ...field,
              id: field.id.toString(),
              tickets: (field.tickets || []).map((ticketId) => ticketId.toString()),
            }))
          : [],
        sessions: item.sessions
          ? item.sessions.map((session) => ({
              ...session,
              id: session.id.toString(),
              session_start: toInput(session.session_start),
              session_end: toInput(session.session_end),
            }))
          : [],
        payment_methods: toPaymentMethodsModel(item.payment_methods),
      };
    });
  }

  public ngAfterViewInit(): void {
    this.fields = [
      {
        type: 'tabs',
        fieldGroup: [
          {
            props: { label: 'General' },
            fieldGroup: [
              { key: 'title', type: 'input', props: { label: 'Title', required: true } },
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
                fieldGroupClassName: 'grid grid-cols-1 md:grid-cols-2 gap-4',
                fieldGroup: [
                  {
                    key: 'event_start',
                    type: 'input',
                    props: { type: 'datetime-local', label: 'Start Date', required: true },
                  },
                  {
                    key: 'event_end',
                    type: 'input',
                    props: { type: 'datetime-local', label: 'End Date', required: true },
                  },
                ],
              },
              {
                key: 'registratable',
                type: 'toggle',
                props: { label: 'Registratable' },
                wrappers: [],
              },
              {
                fieldGroupClassName: 'grid grid-cols-1 md:grid-cols-2 gap-4 mt-4',
                fieldGroup: [
                  {
                    key: 'registration_start',
                    type: 'input',
                    props: { type: 'datetime-local', label: 'Registration Start Date', required: true },
                  },
                  {
                    key: 'registration_end',
                    type: 'input',
                    props: { type: 'datetime-local', label: 'Registration End Date', required: true },
                  },
                ],
                hideExpression: (model) => !model.registratable,
              },
              {
                key: 'participant_max',
                type: 'input',
                props: { label: 'Participant Max' },
              },
            ],
          },
          {
            props: {
              label: 'Sessions',
            },
            fieldGroup: [
              {
                key: 'sessions',
                type: 'collection',
                props: { label: 'Sessions', itemTpl: this.sessionTpl() },
                fieldArray: {
                  fieldGroup: [
                    {
                      key: 'session_start',
                      type: 'input',
                      props: { type: 'datetime-local', label: 'Start Date', required: true },
                    },
                    {
                      key: 'session_end',
                      type: 'input',
                      props: { type: 'datetime-local', label: 'End Date', required: true },
                    },
                  ],
                },
              },
            ],
          },
          {
            props: { label: 'Tickets' },
            fieldGroup: [
              {
                key: 'tickets',
                type: 'collection',
                props: { label: 'Tickets', itemTpl: this.ticketTpl() },
                fieldArray: {
                  fieldGroup: [
                    {
                      key: 'title',
                      type: 'input',
                      props: { label: 'Title', required: true },
                    },
                    {
                      key: 'amount',
                      type: 'input',
                      props: { type: 'number', label: 'Amount', required: true },
                    },
                    {
                      key: 'participant_max',
                      type: 'input',
                      props: {
                        type: 'number',
                        label: 'Participant Max',
                      },
                    },
                    {
                      key: 'member_only',
                      type: 'toggle',
                      props: { label: 'Member Only' },
                    },
                  ],
                },
              },
            ],
          },
          {
            props: { label: 'Participant' },
            fieldGroup: [
              {
                key: 'participant_fields',
                type: 'collection',
                props: { label: 'Fields', itemTpl: this.fieldTpl() },
                fieldArray: {
                  fieldGroup: [
                    {
                      key: 'type',
                      type: 'select',
                      props: {
                        label: 'Field Type',
                        required: true,
                        options: [
                          {
                            label: 'Text',
                            value: 'text',
                          },
                          {
                            label: 'Number',
                            value: 'number',
                          },
                          {
                            label: 'Email',
                            value: 'email',
                          },
                          {
                            label: 'Date',
                            value: 'date',
                          },
                          {
                            label: 'Address',
                            value: 'address',
                          },
                          {
                            label: 'Checkbox',
                            value: 'boolean',
                          },
                          {
                            label: 'Phone',
                            value: 'phone',
                          },
                          {
                            label: 'File',
                            value: 'file',
                          },
                          {
                            label: 'Options',
                            value: 'options',
                          },
                        ],
                      },
                    },
                    {
                      key: 'label',
                      type: 'input',
                      props: { label: 'Field Label', required: true },
                    },
                    {
                      key: 'required',
                      type: 'toggle',
                      props: { label: 'Required' },
                      wrappers: [],
                      className: 'pb-4',
                    },
                    { key: 'description', type: 'textarea', props: { label: 'Description' } },
                    {
                      key: 'tickets',
                      type: 'multicheckbox',
                      props: {
                        label: 'Tickets',
                        type: 'array',
                        options: [],
                      },
                      hooks: {
                        onInit: (field) => {
                          const tickets: { id: string; title: string; price: number }[] =
                            this.model.tickets || [];
                          if (field.props) {
                            field.props.options = tickets.map((ticket) => ({
                              label: ticket.title,
                              value: ticket.id,
                            }));
                          }
                        },
                      },
                    },
                    {
                      key: 'options',
                      type: 'input',
                      props: { label: 'Options (comma separated)' },
                    },
                  ],
                },
              },
            ],
          },
          {
            props: { label: $localize`:@@event.new.step.payment:Payment` },
            fieldGroup: paymentMethodsFields({ item: this.paymentTpl(), period: this.periodTpl() }),
          },
        ],
      },
    ];
  }

  public onSubmit(event: Event): void {
    event.preventDefault();
    // Not required here: events created before the payment methods have
    // none and keep paying by credit card (warning shown instead).
    this.paymentError.set(
      checkPaymentMethods(this.model.payment_methods, this.model.tickets, {
        requireForPaidTickets: false,
      }),
    );
    if (this.form.valid && !this.paymentError()) {
      const data = {
        ...this.model,
        event_start: toDate(this.model.event_start),
        event_end: toDate(this.model.event_end),
        registration_start: this.model.registration_start
          ? toDate(this.model.registration_start)
          : null,
        registration_end: this.model.registration_end ? toDate(this.model.registration_end) : null,
        tickets: (this.model.tickets || []).map((ticket, index) => ({
          ...ticket,
          id: ticket.id.startsWith('new-') ? undefined : ticket.id,
          weight: index,
        })),
        sessions: (this.model.sessions || []).map((session) => ({
          ...session,
          id: session.id.startsWith('new-') ? undefined : session.id,
        })),
        payment_methods: fromPaymentMethodsModel(this.model.payment_methods),
        participant_fields: (this.model.participant_fields || []).map((field, index) => ({
          ...field,
          id: field.id.startsWith('new-') ? undefined : field.id,
          weight: index,
        })),
      };
      this.dispatcher.dispatch(eventEventConfigureEvents.save({ data }));
    }
  }

  public get paymentWarnings(): string[] {
    return paymentMethodsWarnings(this.model.payment_methods, this.model.tickets);
  }

  public paymentTypeLabel(type: PaymentMethodType): string {
    return paymentTypeLabel(type);
  }

  public getTicketNames(tickets: string[]): string {
    return tickets
      .map((ticketId) => {
        const ticket = this.model.tickets?.find((t) => t.id == ticketId);
        return ticket ? ticket.title : null;
      })
      .filter((ticket) => ticket)
      .join(', ');
  }
}
