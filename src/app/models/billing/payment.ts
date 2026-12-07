import type { BadgeMapping } from '../../components/ui/datagrid/table/cell/badge/badge';

export type PaymentType = 'credit' | 'debit';

/** Money received (credit) or paid back (debit). */
export const PAYMENT_TYPES: BadgeMapping = {
  credit: { label: $localize`:@@billing.payment.type.credit:Credit`, color: 'success' },
  debit: { label: $localize`:@@billing.payment.type.debit:Debit`, color: 'danger' },
};

export type Payment = {
  id: number;
  type: PaymentType;
  amount: number;
  currency: string;
  payment_method: string;
  payer_firstname: string;
  payer_lastname: string;
  payer_email: string;
  payed_at: Date;
};
