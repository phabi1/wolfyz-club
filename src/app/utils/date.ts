export function formatDay(day: number): string {
  const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  return days[day] || 'Jour inconnu';
}

export function formatDate(value: number | string | Date): string {
  if (!value) {
    return '';
  }
  if (typeof value === 'string' || typeof value === 'number') {
    value = new Date(value);
  }
  const date = new Date(value);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatTime(value: number | Date): string {
  if (typeof value === 'number') {
    value = new Date(value);
  }
  const hours = value.getHours().toString().padStart(2, '0');
  const minutes = value.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatBirthday(value: string | Date | number): string | null {
  if (!value) {
    return null;
  }

  let date: Date;
  if (typeof value === 'string') {
    date = new Date(value);
  } else if (typeof value === 'number') {
    date = new Date(value);
  } else {
    date = value as Date;
  }

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
  }).format(date);
}


export function toTimestamp(value: Date | string): number {
  if (typeof value === 'string') {
    value = new Date(value);
  }
  return Math.floor(value.getTime() / 1000);
}

export function toDate(value: Date | number | string): Date {
  if (value instanceof Date) {
    return value;
  }

  if (typeof value === 'number') {
    return new Date(value < 1_000_000_000_000 ? value * 1000 : value);
  }

  if (typeof value === 'string') {
    const numeric = Number(value);
    if (!Number.isNaN(numeric)) {
      return new Date(numeric < 1_000_000_000_000 ? numeric * 1000 : numeric);
    }

    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return new Date(0);
}

/** Formats a date for an `<input type="datetime-local">` (YYYY-MM-DDTHH:mm, local time) */
export function toInput(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  const hours = d.getHours().toString().padStart(2, '0');
  const minutes = d.getMinutes().toString().padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}
/** Age in whole years at the reference date (today by default), null when unknown */
export function ageAt(
  birthdate: Date | number | string | null | undefined,
  reference: Date | number | string | null | undefined = new Date(),
): number | null {
  if (birthdate === null || birthdate === undefined || birthdate === '') {
    return null;
  }
  const birth = toDate(birthdate);
  const ref = reference ? toDate(reference) : new Date();
  if (Number.isNaN(birth.getTime()) || birth.getTime() === 0 || birth > ref) {
    return null;
  }
  let age = ref.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    ref.getMonth() < birth.getMonth() ||
    (ref.getMonth() === birth.getMonth() && ref.getDate() < birth.getDate());
  if (beforeBirthday) {
    age--;
  }
  return age;
}

export const MAJORITY_AGE = 18;

/** Formats a date for an `<input type="date">` (YYYY-MM-DD, local time) */
export function toDateInput(value: Date | number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  const d = toDate(value);
  if (Number.isNaN(d.getTime()) || d.getTime() === 0) {
    return '';
  }
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses an `<input type="date">` value. The date is set at local noon so
 * that it stays on the same day whatever the server timezone.
 */
export function fromDateInput(value: string | null | undefined): Date | null {
  if (!value) {
    return null;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) {
    return null;
  }
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
}
