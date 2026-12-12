import { chipValue, filterChips } from './chips';

const status = {
  name: 'status',
  label: 'Status',
  type: 'select',
  options: { values: [{ label: 'Payé', value: 'paid' }] },
};

describe('filterChips', () => {
  it('shows the label of a select option', () => {
    expect(filterChips([status], { status: 'paid' }, 'en-US')).toEqual([
      { name: 'status', label: 'Status', value: 'Payé' },
    ]);
  });

  it('leaves out the filters that are not set', () => {
    expect(filterChips([status], { status: '' }, 'en-US')).toEqual([]);
    expect(chipValue(status, { from: '', to: '' }, 'en-US')).toBeNull();
    expect(chipValue(status, { min: '', max: '' }, 'en-US')).toBeNull();
  });

  it('describes the ranges', () => {
    const id = { name: 'id', label: 'ID', type: 'number', options: {} };
    expect(chipValue(id, { min: 3, max: '' }, 'en-US')).toBe('≥ 3');
    expect(chipValue(id, { min: '', max: 9 }, 'en-US')).toBe('≤ 9');
    expect(chipValue(id, { min: 3, max: 9 }, 'en-US')).toBe('3 – 9');
    const date = { name: 'created_at', label: 'Date', type: 'date', options: {} };
    expect(chipValue(date, { from: '2026-09-01', to: '' }, 'en-US')).toBe('≥ 9/1/26');
  });
});
