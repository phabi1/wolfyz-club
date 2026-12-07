import { toDateInput } from './date';
import { addDays, lastLessonDate } from './lesson';

describe('lastLessonDate', () => {
  // Wednesday 9 December 2026
  const wednesday = new Date(2026, 11, 9, 20, 30);

  it('is today on the day of the lesson', () => {
    expect(lastLessonDate(3, wednesday)).toBe('2026-12-09');
  });

  it('is the last occurrence before today', () => {
    expect(lastLessonDate(1, wednesday)).toBe('2026-12-07');
    expect(lastLessonDate(4, wednesday)).toBe('2026-12-03');
  });

  it('accepts Sunday as 0 or 7', () => {
    expect(lastLessonDate(0, wednesday)).toBe('2026-12-06');
    expect(lastLessonDate(7, wednesday)).toBe('2026-12-06');
  });
});

describe('addDays', () => {
  it('crosses the months', () => {
    expect(toDateInput(addDays(new Date(2026, 11, 28), 6))).toBe('2027-01-03');
    expect(toDateInput(addDays(new Date(2027, 0, 1), -1))).toBe('2026-12-31');
  });
});
