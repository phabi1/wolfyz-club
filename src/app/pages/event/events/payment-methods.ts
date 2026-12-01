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

/**
 * Problem of the payment methods, null when they are fine.
 *
 * Not done with formly validators: the collection dialog can only be saved
 * when the whole form is valid, so a form-level rule would block the edition
 * of the other collections.
 */
export function checkPaymentMethods(
  methods: PaymentMethodModel[],
  tickets: { amount?: number | null }[],
): string | null {
  const hasPaidTicket = tickets.some((ticket) => (ticket.amount ?? 0) > 0);
  if (hasPaidTicket && !methods.length) {
    return $localize`:@@event.new.payment.required:At least one payment method is required because some tickets are not free.`;
  }
  const tooFewInstallments = methods.some(
    (method) =>
      method.type === 'credit_card_x' &&
      (method.options?.periods ?? []).filter((period) => period.date).length < MIN_INSTALLMENTS,
  );
  if (tooFewInstallments) {
    return $localize`:@@event.new.payment.installments:A payment in installments needs at least ${MIN_INSTALLMENTS}:count: installment dates.`;
  }
  return null;
}

/** API format → form model. */
export function toPaymentMethodsModel(methods: PaymentMethod[] | undefined): PaymentMethodModel[] {
  return (methods ?? []).map((method) => ({
    id: method.id,
    title: method.title,
    type: method.type,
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
 * form already open sends it back), new ones ("new-…" from the collection)
 * get a free "<type>_<n>" one.
 */
export function fromPaymentMethodsModel(methods: PaymentMethodModel[]): PaymentMethod[] {
  const isNew = (id: string | undefined) => !id || id.startsWith('new-');
  const used = new Set(methods.filter((method) => !isNew(method.id)).map((method) => method.id));

  return methods.map((method) => {
    let id = method.id;
    if (isNew(id)) {
      let n = 1;
      while (used.has(`${method.type}_${n}`)) {
        n++;
      }
      id = `${method.type}_${n}`;
      used.add(id);
    }

    return {
      id,
      title: method.title.trim(),
      type: method.type,
      ...(method.type === 'credit_card_x'
        ? {
            options: {
              periods: (method.options?.periods ?? [])
                .map((period) => period.date)
                .filter(Boolean)
                .sort(),
            },
          }
        : {}),
    };
  });
}
