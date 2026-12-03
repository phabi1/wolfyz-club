import type { ParticipantField } from '../../../../models/event/participant-field';
import type { Ticket } from '../../../../models/event/ticket';
import type { ParticipantImportRow } from '../../../../services/event/participant.service';
import { CsvTable, normalizeLabel, parseDate, toIsoDay } from '../../../../utils/csv';

/** Data of a participant that a column of the file can fill. */
export type ImportTarget = {
  key: string;
  label: string;
  required?: boolean;
  /** Normalized headers recognized for this target, the best first. */
  synonyms: string[];
  field?: ParticipantField;
};

/** Target key => index of the column of the file, null: not imported. */
export type ColumnMapping = Record<string, number | null>;

export type StatusChoice = 'paid' | 'pending' | 'skip';

export type ImportOptions = {
  mapping: ColumnMapping;
  /** Value of the ticket column => ticket id. */
  ticketValues: Record<string, number | null>;
  /** Ticket of every participant when no column gives it. */
  fixedTicketId: number | null;
  /** Value of the status column => what to do with the row. */
  statusValues: Record<string, StatusChoice>;
};

export type BuiltImport = {
  rows: ParticipantImportRow[];
  /** Index in the file of each row sent. */
  sourceIndexes: number[];
  /** Rows of the file left out because of their status. */
  ignored: number;
};

/** Field types whose value can be read from a single cell. */
const IMPORTABLE_FIELD_TYPES = ['text', 'number', 'email', 'date', 'phone', 'boolean', 'options'];

export function importTargets(fields: ParticipantField[]): ImportTarget[] {
  const targets: ImportTarget[] = [
    {
      key: 'firstname',
      label: $localize`:@@event.import.target.firstname:Firstname`,
      required: true,
      synonyms: ['prenom adherent', 'prenom participant', 'prenom', 'firstname', 'first name'],
    },
    {
      key: 'lastname',
      label: $localize`:@@event.import.target.lastname:Lastname`,
      required: true,
      synonyms: ['nom adherent', 'nom participant', 'nom', 'lastname', 'last name', 'nom de famille'],
    },
    {
      key: 'ticket',
      label: $localize`:@@event.import.target.ticket:Ticket`,
      synonyms: ['tarif', 'billet', 'ticket', 'formule'],
    },
    {
      key: 'reference',
      label: $localize`:@@event.import.target.reference:Order reference`,
      synonyms: ['reference commande', 'reference', 'numero de commande', 'numero commande', 'order id', 'commande'],
    },
    {
      key: 'status',
      label: $localize`:@@event.import.target.status:Order status`,
      synonyms: ['statut de la commande', 'statut commande', 'statut', 'status', 'etat'],
    },
    {
      key: 'paid_at',
      label: $localize`:@@event.import.target.paidAt:Payment date`,
      synonyms: ['date de la commande', 'date commande', 'date de paiement', 'date paiement', 'date du paiement'],
    },
    {
      key: 'payer_firstname',
      label: $localize`:@@event.import.target.payerFirstname:Payer firstname`,
      synonyms: ['prenom payeur', 'prenom acheteur', 'prenom contact'],
    },
    {
      key: 'payer_lastname',
      label: $localize`:@@event.import.target.payerLastname:Payer lastname`,
      synonyms: ['nom payeur', 'nom acheteur', 'nom contact'],
    },
    {
      key: 'payer_email',
      label: $localize`:@@event.import.target.payerEmail:Payer email`,
      synonyms: ['email payeur', 'email acheteur', 'email', 'e mail', 'mail', 'courriel'],
    },
    {
      key: 'payer_phone',
      label: $localize`:@@event.import.target.payerPhone:Payer phone`,
      // Before the phone fields of the participants: the phone of a
      // HelloAsso export ("Téléphone") is the payer's.
      synonyms: ['telephone payeur', 'telephone acheteur', 'telephone contact', 'telephone', 'tel', 'portable', 'phone'],
    },
  ];

  for (const field of fields) {
    if (!IMPORTABLE_FIELD_TYPES.includes(field.type)) {
      continue;
    }
    const synonyms = [normalizeLabel(field.label)];
    if (field.type === 'phone') {
      synonyms.push('telephone', 'tel', 'portable', 'phone');
    }
    targets.push({ key: fieldKey(field), label: field.label, synonyms, field });
  }

  return targets;
}

export function fieldKey(field: ParticipantField): string {
  return `field:${field.id}`;
}

/** Proposes a column for each target from the headers of the file. */
export function guessMapping(targets: ImportTarget[], headers: string[]): ColumnMapping {
  const normalized = headers.map((header) => normalizeLabel(header));
  const used = new Set<number>();
  const mapping: ColumnMapping = {};

  for (const target of targets) {
    mapping[target.key] = null;
  }

  // Same header first, then a header containing a synonym.
  const passes: ((header: string, synonym: string) => boolean)[] = [
    (header, synonym) => header === synonym,
    (header, synonym) => synonym.length > 3 && header.includes(synonym),
  ];
  for (const matches of passes) {
    for (const target of targets) {
      if (mapping[target.key] !== null) {
        continue;
      }
      for (const synonym of target.synonyms) {
        const index = normalized.findIndex((header, i) => !used.has(i) && matches(header, synonym));
        if (index !== -1) {
          mapping[target.key] = index;
          used.add(index);
          break;
        }
      }
    }
  }

  return mapping;
}

/** Distinct non empty values of a column, in order of appearance. */
export function distinctValues(table: CsvTable, column: number | null): string[] {
  if (column === null) {
    return [];
  }
  const values = new Set<string>();
  for (const row of table.rows) {
    const value = (row[column] ?? '').trim();
    if (value) {
      values.add(value);
    }
  }
  return [...values];
}

/** Proposes the ticket of each value of the ticket column, by title. */
export function guessTickets(values: string[], tickets: Ticket[]): Record<string, number | null> {
  const result: Record<string, number | null> = {};
  for (const value of values) {
    const v = normalizeLabel(value);
    const exact = tickets.find((ticket) => normalizeLabel(ticket.title) === v);
    // Otherwise the longest title found in the value (or the reverse):
    // "Non adhérent" is not "Adhérent".
    const partial = tickets
      .filter((ticket) => {
        const t = normalizeLabel(ticket.title);
        return t !== '' && (v.includes(t) || t.includes(v));
      })
      .sort((a, b) => b.title.length - a.title.length)[0];
    result[value] = (exact ?? partial)?.id ?? (tickets.length === 1 ? tickets[0].id : null);
  }
  return result;
}

const PAID_STATUSES = ['valide', 'validee', 'paye', 'payee', 'paid', 'autorise', 'authorized', 'ok', 'succeeded'];
const SKIPPED_STATUSES = ['annule', 'annulee', 'cancelled', 'canceled', 'rembourse', 'remboursee', 'refunded', 'refuse', 'refusee', 'refused'];

export function guessStatuses(values: string[]): Record<string, StatusChoice> {
  const result: Record<string, StatusChoice> = {};
  for (const value of values) {
    const v = normalizeLabel(value);
    result[value] = PAID_STATUSES.includes(v) ? 'paid' : SKIPPED_STATUSES.includes(v) ? 'skip' : 'pending';
  }
  return result;
}

export function buildImport(
  table: CsvTable,
  targets: ImportTarget[],
  options: ImportOptions,
): BuiltImport {
  const { mapping } = options;
  const cell = (row: string[], key: string): string => {
    const column = mapping[key];
    return column === null || column === undefined ? '' : (row[column] ?? '').trim();
  };
  const fieldTargets = targets.filter((target) => target.field && mapping[target.key] != null);

  const built: BuiltImport = { rows: [], sourceIndexes: [], ignored: 0 };

  table.rows.forEach((row, index) => {
    let status: StatusChoice = 'paid';
    if (mapping['status'] != null) {
      status = options.statusValues[cell(row, 'status')] ?? 'pending';
    }
    if (status === 'skip') {
      built.ignored++;
      return;
    }

    const ticketId =
      mapping['ticket'] != null
        ? (options.ticketValues[cell(row, 'ticket')] ?? null)
        : options.fixedTicketId;

    const fields: Record<string, unknown> = {};
    for (const target of fieldTargets) {
      const field = target.field!;
      // Only the fields asked for this ticket, as on the website form.
      if (ticketId !== null && field.tickets.length > 0 && !field.tickets.includes(String(ticketId))) {
        continue;
      }
      const value = convertFieldValue(field, cell(row, target.key));
      if (value !== null) {
        fields[String(field.id)] = value;
      }
    }

    const paidAt = parseDate(cell(row, 'paid_at'));

    built.rows.push({
      reference: cell(row, 'reference') || null,
      firstname: cell(row, 'firstname'),
      lastname: cell(row, 'lastname'),
      ticket_id: ticketId ?? 0,
      fields,
      status,
      paid_at: paidAt ? Math.floor(paidAt.getTime() / 1000) : null,
      payer: {
        firstname: cell(row, 'payer_firstname') || null,
        lastname: cell(row, 'payer_lastname') || null,
        email: cell(row, 'payer_email') || null,
        phone: cell(row, 'payer_phone') || null,
      },
    });
    built.sourceIndexes.push(index);
  });

  return built;
}

/** Value of a cell in the format saved by the website form, null: no value. */
export function convertFieldValue(field: ParticipantField, raw: string): unknown {
  if (raw === '') {
    return null;
  }

  switch (field.type) {
    case 'boolean': {
      const v = normalizeLabel(raw);
      return ['oui', 'yes', 'true', 'vrai', '1', 'x'].includes(v);
    }
    case 'date': {
      const date = parseDate(raw);
      return date ? toIsoDay(date) : raw;
    }
    case 'number': {
      const n = Number(raw.replace(/\s/g, '').replace(',', '.'));
      return Number.isFinite(n) ? n : raw;
    }
    case 'options': {
      const values: string[] = (field.options as any)?.values ?? [];
      const v = normalizeLabel(raw);
      return values.find((option) => normalizeLabel(option) === v) ?? raw;
    }
    default:
      return raw;
  }
}
