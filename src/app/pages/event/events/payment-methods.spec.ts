import {
  checkPaymentMethods,
  fromPaymentMethodsModel,
  toPaymentMethodsModel,
} from './payment-methods';

describe('payment methods of an event', () => {
  it('keeps the ids of existing methods and gives free ones to new methods', () => {
    const methods = fromPaymentMethodsModel([
      { id: 'check_1', title: ' Chèque ', type: 'check' },
      { id: 'new-1', title: 'Chèque bis', type: 'check' },
      { id: 'new-2', title: 'CB', type: 'credit_card' },
    ]);

    expect(methods.map((method) => method.id)).toEqual(['check_1', 'check_2', 'credit_card_1']);
    expect(methods[0].title).toBe('Chèque');
  });

  it('round-trips the installments, sorted', () => {
    const model = toPaymentMethodsModel([
      {
        id: 'cb3',
        title: 'En 3 fois',
        type: 'credit_card_x',
        options: { periods: ['2027-02-01', '2026-12-01', '2027-01-01'] },
      },
    ]);

    expect(model[0].options?.periods?.map((period) => period.date)).toEqual([
      '2027-02-01',
      '2026-12-01',
      '2027-01-01',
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

  it('checks the methods', () => {
    expect(checkPaymentMethods([], [{ amount: 0 }])).toBeNull();
    expect(checkPaymentMethods([], [{ amount: 1500 }])).toBeTruthy();
    expect(
      checkPaymentMethods(
        [{ id: 'x', title: 'X', type: 'credit_card_x', options: { periods: [{ id: 'p', date: '2027-01-01' }] } }],
        [],
      ),
    ).toBeTruthy();
  });
});
