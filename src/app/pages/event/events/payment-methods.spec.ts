import {
  checkPaymentMethods,
  fromPaymentMethodsModel,
  PaymentMethodModel,
  paymentMethodsWarnings,
  toPaymentMethodsModel,
} from './payment-methods';

const installments = (dates: string[]): PaymentMethodModel => ({
  id: 'cb',
  title: 'En plusieurs fois',
  type: 'credit_card_x',
  options: { periods: dates.map((date, index) => ({ id: `p${index}`, date })) },
});

describe('payment methods of an event', () => {
  it('keeps the ids of existing methods and gives new random ids to new methods', () => {
    const [existing] = toPaymentMethodsModel([{ id: 'check_1', title: ' Chèque ', type: 'check' }]);
    const methods = fromPaymentMethodsModel([
      existing,
      { id: 'new-1', title: 'Chèque bis', type: 'check' },
      { id: 'new-2', title: 'CB', type: 'credit_card' },
    ]);

    expect(methods[0]).toEqual({ id: 'check_1', title: 'Chèque', type: 'check' });
    expect(methods[1].id).toMatch(/^check_[a-z0-9]+$/);
    expect(methods[1].id).not.toBe('check_1');
    expect(methods[2].id).toMatch(/^credit_card_[a-z0-9]+$/);
  });

  it('gives a new id to a method whose type changed', () => {
    const [method] = toPaymentMethodsModel([{ id: 'check_1', title: 'Chèque', type: 'check' }]);

    const [saved] = fromPaymentMethodsModel([{ ...method, type: 'bank_transfer' }]);

    expect(saved.id).toMatch(/^bank_transfer_[a-z0-9]+$/);
  });

  it('round-trips the installments, sorted and without duplicates', () => {
    const model = toPaymentMethodsModel([
      {
        id: 'cb3',
        title: 'En 3 fois',
        type: 'credit_card_x',
        options: { periods: ['2027-02-01', '2026-12-01', '2027-01-01', '2027-01-01'] },
      },
    ]);

    expect(fromPaymentMethodsModel(model)[0].options?.periods).toEqual([
      '2026-12-01',
      '2027-01-01',
      '2027-02-01',
    ]);
  });

  it('only keeps installments for a payment in installments', () => {
    const [method] = fromPaymentMethodsModel([
      { id: 'x', title: 'CB', type: 'credit_card', options: { periods: [{ id: 'p', date: '2027-01-01' }] } },
    ]);

    expect(method.options).toBeUndefined();
  });

  it('requires a method for paid tickets only when asked', () => {
    const paid = [{ amount: 1500 }];

    expect(checkPaymentMethods([], paid, { requireForPaidTickets: true })).toBeTruthy();
    expect(checkPaymentMethods([], paid, { requireForPaidTickets: false })).toBeNull();
    expect(checkPaymentMethods([], [{ amount: 0 }], { requireForPaidTickets: true })).toBeNull();
  });

  it('requires two distinct installment dates', () => {
    const check = (dates: string[]) =>
      checkPaymentMethods([installments(dates)], [], { requireForPaidTickets: true });

    expect(check(['2027-01-01'])).toBeTruthy();
    expect(check(['2027-01-01', '2027-01-01'])).toBeTruthy();
    expect(check(['2027-01-01', '', '2027-02-01'])).toBeNull();
  });

  it('warns about passed installment dates and missing methods', () => {
    expect(paymentMethodsWarnings([], [{ amount: 1500 }], '2026-12-01')).toHaveLength(1);
    expect(paymentMethodsWarnings([], [{ amount: 0 }], '2026-12-01')).toEqual([]);

    const method = installments(['2026-11-01', '2026-11-15', '2027-01-01', '2027-02-01']);
    expect(paymentMethodsWarnings([method], [], '2026-10-01')).toEqual([]);
    // The first date is charged at registration whatever its date.
    expect(paymentMethodsWarnings([method], [], '2026-11-10')).toEqual([]);
    expect(paymentMethodsWarnings([method], [], '2026-12-01')[0]).toContain('3');
    expect(paymentMethodsWarnings([method], [], '2027-02-01')[0]).toContain('at once');
  });
});
