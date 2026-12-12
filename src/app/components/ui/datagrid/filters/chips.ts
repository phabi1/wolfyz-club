import { formatDate } from '@angular/common';

export type FilterChip = { name: string; label: string; value: string };

type ChipSource = {
  name: string;
  label: string;
  type: string;
  options: Record<string, any>;
};

function isEmpty(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

function day(value: string, locale: string): string {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : formatDate(date, 'shortDate', locale);
}

function range(from: string, to: string): string {
  if (from && to) return `${from} – ${to}`;
  return from ? `≥ ${from}` : `≤ ${to}`;
}

/** Text shown in the chip of a filter, or null when the filter is not set. */
export function chipValue(filter: ChipSource, value: any, locale: string): string | null {
  if (isEmpty(value)) {
    return null;
  }
  if (typeof value === 'object') {
    if ('from' in value || 'to' in value) {
      const from = isEmpty(value.from) ? '' : day(String(value.from), locale);
      const to = isEmpty(value.to) ? '' : day(String(value.to), locale);
      return from || to ? range(from, to) : null;
    }
    if ('min' in value || 'max' in value) {
      const min = isEmpty(value.min) ? '' : String(value.min);
      const max = isEmpty(value.max) ? '' : String(value.max);
      return min || max ? range(min, max) : null;
    }
    return null;
  }
  if (filter.type === 'select') {
    const values: { label: string; value: any }[] = filter.options?.['values'] ?? [];
    const option = values.find((item) => String(item.value) === String(value));
    return option ? option.label : String(value);
  }
  return String(value);
}

/** Chips of the filters that are set, in the order of the columns. */
export function filterChips(
  filters: ChipSource[],
  values: Record<string, any>,
  locale: string,
): FilterChip[] {
  return filters.flatMap((filter) => {
    const value = chipValue(filter, values?.[filter.name], locale);
    return value === null ? [] : [{ name: filter.name, label: filter.label, value }];
  });
}
