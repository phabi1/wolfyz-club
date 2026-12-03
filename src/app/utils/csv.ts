export type CsvTable = {
  headers: string[];
  rows: string[][];
};

/**
 * Parses a CSV text (RFC 4180 quotes, ";" "," or tab separator detected on
 * the header line, UTF-8 BOM removed). Empty lines are ignored and every row
 * has as many cells as there are headers.
 */
export function parseCsv(text: string): CsvTable {
  const content = text.replace(/^﻿/, '');
  const delimiter = detectDelimiter(content);

  const records: string[][] = [];
  let record: string[] = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];

    if (quoted) {
      if (char === '"') {
        if (content[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      record.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && content[i + 1] === '\n') {
        i++;
      }
      record.push(cell);
      records.push(record);
      record = [];
      cell = '';
    } else {
      cell += char;
    }
  }
  if (cell !== '' || record.length > 0) {
    record.push(cell);
    records.push(record);
  }

  const nonEmpty = records.filter((r) => r.some((value) => value.trim() !== ''));
  if (nonEmpty.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = nonEmpty[0].map((header) => header.trim());
  const rows = nonEmpty
    .slice(1)
    .map((r) => headers.map((_, index) => (r[index] ?? '').trim()));

  return { headers, rows };
}

function detectDelimiter(content: string): string {
  const firstLine = content.split(/\r?\n/, 1)[0] ?? '';
  const candidates = [';', ',', '\t'];
  let best = ';';
  let bestCount = -1;
  for (const candidate of candidates) {
    const count = firstLine.split(candidate).length - 1;
    if (count > bestCount) {
      best = candidate;
      bestCount = count;
    }
  }
  return best;
}

/** Lower case, without accents, punctuation or extra spaces: for comparisons. */
export function normalizeLabel(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** "27/02/2021", "27/02/2021 21:37", "2021-02-27" or "2021-02-27T21:37" to a Date. */
export function parseDate(value: string | null | undefined): Date | null {
  const text = (value ?? '').trim();
  if (!text) {
    return null;
  }

  let match = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (match) {
    const [, d, m, y, h, i, s] = match;
    return validDate(+y, +m, +d, +(h ?? 0), +(i ?? 0), +(s ?? 0));
  }

  match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (match) {
    const [, y, m, d, h, i, s] = match;
    return validDate(+y, +m, +d, +(h ?? 0), +(i ?? 0), +(s ?? 0));
  }

  return null;
}

function validDate(y: number, m: number, d: number, h: number, i: number, s: number): Date | null {
  const date = new Date(y, m - 1, d, h, i, s);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return null;
  }
  return date;
}

/** Date to "YYYY-MM-DD", the value of an <input type="date">. */
export function toIsoDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
