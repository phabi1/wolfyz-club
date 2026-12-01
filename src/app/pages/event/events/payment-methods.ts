import type { TemplateRef } from '@angular/core';
import type { FormlyFieldConfig } from '@ngx-formly/core';
import type { PaymentMethod, PaymentMethodType } from '../../../models/event/event';

/**
 * Payment step of the event forms (creation and configuration): formly
 * fields, checks and conversion between the API format and the form model.
 */

/** Form model of a payment method (collection items need an id). */
export type PaymentMethodModel = {
  id: string;
  title: string;
  type: PaymentMethodType;
  options?: { periods?: { id: string; date: string }[] };
  /** Type when loaded from the API: a method whose type changes gets a new id. */
  saved_type?: PaymentMethodType;
};

/** Minimum number of installments of a "credit_card_x" payment method. */
export const MIN_INSTALLMENTS = 2;

export const PAYMENT_TYPES: { value: PaymentMethodType; label: string }[] = [
  {
    value: 'credit_card',
    label: $localize`:@@event.paymentType.creditCard:Credit card (single payment)`,
  },
  {
    value: 'credit_card_x',
    label: $localize`:@@event.paymentType.creditCardX:Credit card (installments)`,
  },
  { value: 'bank_transfer', label: $localize`:@@event.paymentType.bankTransfer:Bank transfer` },
  { value: 'check', label: $localize`:@@event.paymentType.check:Check` },
];

export function paymentTypeLabel(type: PaymentMethodType): string {
  return PAYMENT_TYPES.find((option) => option.value === type)?.label ?? type;
}

/** Fields of the payment step (bound to the "payment_methods" key). */
export function paymentMethodsFields(templates: {
  item: TemplateRef<unknown>;
  period: TemplateRef<unknown>;
}): FormlyFieldConfig[] {
  return [
    {
      key: 'payment_methods',
      type: 'collection',
      props: {
        label: $localize`:@@event.new.step.paymentMethods:Payment methods`,
        itemTpl: templates.item,
      },
      fieldArray: {
        fieldGroup: [
          {
            key: 'type',
            type: 'select',
            defaultValue: 'credit_card',
            props: {
              label: $localize`:@@event.form.paymentType:Payment type`,
              required: true,
              options: PAYMENT_TYPES,
            },
          },
          {
            key: 'title',
            type: 'input',
            props: {
              label: $localize`:@@event.form.paymentTitle:Label shown at registration`,
              required: true,
            },
          },
          {
            key: 'options',
            hideExpression: (model: PaymentMethodModel) => model?.type !== 'credit_card_x',
            fieldGroup: [
              {
                key: 'periods',
                type: 'collection',
                defaultValue: [],
                props: {
                  label: $localize`:@@event.form.paymentPeriods:Installments`,
                  description: $localize`:@@event.form.paymentPeriodsHint:The first installment is charged at registration.`,
                  itemTpl: templates.period,
                },
                fieldArray: {
                  fieldGroup: [
                    {
                      key: 'date',
                      type: 'input',
                      props: {
                        type: 'date',
                        label: $localize`:@@event.form.paymentPeriodDate:Date`,
                        required: true,
                      },
                    },
                  ],
                },
              },
            ],
          },
        ],
      },
    },
  ];
}

/** Today as YYYY-MM-DD (local time), the format of the installment dates. */
export function today(): string {
  const now = new Date();
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function distinctDates(method: PaymentMethodModel): string[] {
  const dates = (method.options?.periods ?? []).map((period) => period.date).filter(Boolean);
  return [...new Set(dates)].sort();
}

/**
 * Problem that prevents saving the payment methods, null when there is none.
 * `requireForPaidTickets`: at least one method when a ticket is not free
 * (new events; existing events without methods keep paying by credit card).
 *
 * Not done with formly validators: the collection dialog can only be saved
 * when the whole form is valid, so a form-level rule would block the edition
 * of the other collections.
 */
export function checkPaymentMethods(
  methods: PaymentMethodModel[],
  tickets: { amount?: number | null }[],
  { requireForPaidTickets }: { requireForPaidTickets: boolean },
): string | null {
  const hasPaidTicket = tickets.some((ticket) => (ticket.amount ?? 0) > 0);
  if (requireForPaidTickets && hasPaidTicket && !methods.length) {
    return $localize`:@@event.new.payment.required:At least one payment method is required because some tickets are not free.`;
  }
  const tooFewInstallments = methods.some(
    (method) => method.type === 'credit_card_x' && distinctDates(method).length < MIN_INSTALLMENTS,
  );
  if (tooFewInstallments) {
    return $localize`:@@event.new.payment.installments:A payment in installments needs at least ${MIN_INSTALLMENTS}:count: installment dates.`;
  }
  return null;
}

/**
 * Things to know before saving that do not prevent it: installment dates
 * already passed are dropped at registration (the first one is charged at
 * registration whatever its date).
 */
export function paymentMethodsWarnings(
  methods: PaymentMethodModel[],
  tickets: { amount?: number | null }[],
  now: string = today(),
): string[] {
  const warnings: string[] = [];
  const hasPaidTicket = tickets.some((ticket) => (ticket.amount ?? 0) > 0);
  if (hasPaidTicket && !methods.length) {
    warnings.push(
      $localize`:@@event.payment.warning.none:Without payment method, registrations are paid by credit card.`,
    );
  }
  for (const method of methods) {
    if (method.type !== 'credit_card_x') {
      continue;
    }
    const dates = distinctDates(method);
    const passed = dates.slice(1).filter((date) => date <= now).length;
    if (dates.length >= MIN_INSTALLMENTS && passed > 0) {
      const count = dates.length - passed;
      warnings.push(
        count < MIN_INSTALLMENTS
          ? $localize`:@@event.payment.warning.single:"${method.title}:title:": the installment dates are passed, it will be paid at once.`
          : $localize`:@@event.payment.warning.passed:"${method.title}:title:": passed installment dates are ignored, ${count}:count: installments left.`,
      );
    }
  }
  return warnings;
}

/** API format → form model. */
export function toPaymentMethodsModel(methods: PaymentMethod[] | undefined): PaymentMethodModel[] {
  return (methods ?? []).map((method) => ({
    id: method.id,
    title: method.title,
    type: method.type,
    saved_type: method.type,
    options: {
      periods: (method.options?.periods ?? []).map((date, index) => ({
        id: `${method.id}-${index}`,
        date,
      })),
    },
  }));
}

/**
 * Form model → API format. Existing methods keep their id (a registration
 * form already open sends it back). New methods ("new-…" from the
 * collection) and methods whose type changed get a new random id, so that an
 * id is never given to another method.
 */
export function fromPaymentMethodsModel(methods: PaymentMethodModel[]): PaymentMethod[] {
  const keepsId = (method: PaymentMethodModel) =>
    !!method.id && !method.id.startsWith('new-') && method.saved_type === method.type;
  const used = new Set(methods.filter(keepsId).map((method) => method.id));

  return methods.map((method) => {
    let id = method.id;
    if (!keepsId(method)) {
      do {
        id = `${method.type}_${Math.random().toString(36).slice(2, 8)}`;
      } while (used.has(id));
      used.add(id);
    }

    return {
      id,
      title: method.title.trim(),
      type: method.type,
      ...(method.type === 'credit_card_x'
        ? { options: { periods: distinctDates(method) } }
        : {}),
    };
  });
}
