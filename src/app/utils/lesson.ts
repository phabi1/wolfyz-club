import { Lesson } from '../models/membership/lesson';
import { formatDay, formatTime, toDateInput } from './date';

export function formatLessonTitle(lesson: Lesson) {
  return (
    formatDay(lesson.day) +
    ' ' +
    formatTime(lesson.lesson_start) +
    ' - ' +
    formatTime(lesson.lesson_end)
  );
}

/**
 * The last date of a weekly lesson (`day`: 0 = Sunday, 7 accepted too) up to
 * the reference date included, as YYYY-MM-DD
 */
export function lastLessonDate(day: number, reference: Date = new Date()): string {
  const date = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate(), 12);
  const back = (date.getDay() - (day % 7) + 7) % 7;
  date.setDate(date.getDate() - back);
  return toDateInput(date);
}

/** The date `days` days later (or earlier), at noon */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
  return result;
}
