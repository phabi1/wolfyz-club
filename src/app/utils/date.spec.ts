import { toDate, toInput, toTimestamp } from './date';

describe('toInput', () => {
  it('formats a date for an <input type="datetime-local">', () => {
    expect(toInput(new Date(2026, 3, 14, 9, 30, 45))).toBe('2026-04-14T09:30');
  });

  it('gives back the same date and time once saved', () => {
    const date = new Date(2026, 9, 20, 14, 5);
    expect(toDate(toTimestamp(toInput(date)))).toEqual(date);
  });
});
