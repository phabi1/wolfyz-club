import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Page } from '../../../../components/ui/page/page';
import { createEmptyEvent, Event } from '../../../../models/event/event';
import { EventService } from '../../../../services/event/event.service';
import {
  ParticipantImportResult,
  ParticipantImportRowStatus,
  ParticipantService,
} from '../../../../services/event/participant.service';
import { CsvTable, parseCsv } from '../../../../utils/csv';
import {
  buildImport,
  ColumnMapping,
  distinctValues,
  guessMapping,
  guessStatuses,
  guessTickets,
  importTargets,
  StatusChoice,
} from './mapping';
import { injectSectionUrl } from '../../../../utils/route';

type PreviewRow = {
  line: number;
  firstname: string;
  lastname: string;
  ticket: string;
  status: ParticipantImportRowStatus;
  message?: string;
};

@Component({
  selector: 'app-event-import',
  imports: [Page, MatButtonModule, MatSelectModule, RouterLink],
  templateUrl: './import.html',
  styleUrl: './import.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Import {
  readonly section = injectSectionUrl();
  private readonly route = inject(ActivatedRoute);
  private readonly eventService = inject(EventService);
  private readonly participantService = inject(ParticipantService);

  protected readonly eventId = Number(this.route.snapshot.paramMap.get('eventId'));

  protected readonly loading = signal(true);
  protected readonly event = signal<Event>(createEmptyEvent());
  protected readonly tickets = computed(() => this.event().tickets ?? []);
  protected readonly targets = computed(() => importTargets(this.event().participant_fields ?? []));

  protected readonly fileName = signal('');
  protected readonly table = signal<CsvTable | null>(null);
  protected readonly fileError = signal('');

  protected readonly mapping = signal<ColumnMapping>({});
  protected readonly ticketValues = signal<Record<string, number | null>>({});
  protected readonly fixedTicketId = signal<number | null>(null);
  protected readonly statusValues = signal<Record<string, StatusChoice>>({});

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  /** Result of the dry run for the current mapping. */
  protected readonly preview = signal<ParticipantImportResult | null>(null);
  /** Result of the import, once done. */
  protected readonly result = signal<ParticipantImportResult | null>(null);

  protected readonly statusChoices: { value: StatusChoice; label: string }[] = [
    { value: 'paid', label: $localize`:@@event.import.status.paid:Paid` },
    { value: 'pending', label: $localize`:@@event.import.status.pending:Pending payment` },
    { value: 'skip', label: $localize`:@@event.import.status.skip:Do not import` },
  ];

  protected readonly ticketColumnValues = computed(() => {
    const table = this.table();
    return table ? distinctValues(table, this.mapping()['ticket'] ?? null) : [];
  });

  protected readonly statusColumnValues = computed(() => {
    const table = this.table();
    return table ? distinctValues(table, this.mapping()['status'] ?? null) : [];
  });

  protected readonly built = computed(() => {
    const table = this.table();
    if (!table) {
      return null;
    }
    return buildImport(table, this.targets(), {
      mapping: this.mapping(),
      ticketValues: this.ticketValues(),
      fixedTicketId: this.fixedTicketId(),
      statusValues: this.statusValues(),
    });
  });

  /** What is still to choose before the file can be checked. */
  protected readonly missing = computed(() => {
    const missing: string[] = [];
    const mapping = this.mapping();
    for (const target of this.targets()) {
      if (target.required && mapping[target.key] == null) {
        missing.push(target.label);
      }
    }
    if (mapping['ticket'] == null) {
      if (this.fixedTicketId() === null) {
        missing.push($localize`:@@event.import.missing.ticket:Ticket`);
      }
    } else if (this.ticketColumnValues().some((value) => this.ticketValues()[value] == null)) {
      missing.push($localize`:@@event.import.missing.ticketValues:Ticket of every value`);
    }
    return missing;
  });

  protected readonly previewRows = computed<PreviewRow[]>(() => {
    const report = this.result() ?? this.preview();
    const built = this.built();
    if (!report || !built) {
      return [];
    }
    const titles = new Map(this.tickets().map((ticket) => [ticket.id, ticket.title]));
    return report.rows.map((row) => {
      const sent = built.rows[row.index];
      return {
        // Line in the file: 1 is the header.
        line: built.sourceIndexes[row.index] + 2,
        firstname: sent?.firstname ?? '',
        lastname: sent?.lastname ?? '',
        ticket: titles.get(sent?.ticket_id) ?? '',
        status: row.status,
        message: row.message,
      };
    });
  });

  constructor() {
    this.eventService
      .item(this.eventId)
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (event) => {
          this.event.set(event);
          if (event.tickets?.length === 1) {
            this.fixedTicketId.set(event.tickets[0].id);
          }
          this.loading.set(false);
        },
        error: () => {
          this.error.set($localize`:@@event.import.error.event:The event could not be loaded.`);
          this.loading.set(false);
        },
      });
  }

  protected async onFileSelected(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    this.reset();
    this.fileName.set(file.name);

    const table = parseCsv(await readText(file));
    if (table.headers.length === 0 || table.rows.length === 0) {
      this.fileError.set($localize`:@@event.import.error.emptyFile:No participant found in this file.`);
      return;
    }

    const mapping = guessMapping(this.targets(), table.headers);
    this.table.set(table);
    this.mapping.set(mapping);
    this.ticketValues.set(guessTickets(distinctValues(table, mapping['ticket']), this.tickets()));
    this.statusValues.set(guessStatuses(distinctValues(table, mapping['status'])));
  }

  protected setColumn(key: string, column: number | null): void {
    const mapping = { ...this.mapping(), [key]: column };
    this.mapping.set(mapping);
    const table = this.table()!;
    if (key === 'ticket') {
      this.ticketValues.set(guessTickets(distinctValues(table, column), this.tickets()));
    }
    if (key === 'status') {
      this.statusValues.set(guessStatuses(distinctValues(table, column)));
    }
    this.preview.set(null);
  }

  protected setTicketValue(value: string, ticketId: number | null): void {
    this.ticketValues.set({ ...this.ticketValues(), [value]: ticketId });
    this.preview.set(null);
  }

  protected setFixedTicket(ticketId: number | null): void {
    this.fixedTicketId.set(ticketId);
    this.preview.set(null);
  }

  protected setStatusValue(value: string, choice: StatusChoice): void {
    this.statusValues.set({ ...this.statusValues(), [value]: choice });
    this.preview.set(null);
  }

  /** First rows of the file, to recognize a column. */
  protected sample(column: number | null): string {
    const table = this.table();
    if (!table || column === null) {
      return '';
    }
    return table.rows
      .map((row) => row[column])
      .filter((value) => value)
      .slice(0, 3)
      .join(' · ');
  }

  protected check(): void {
    this.send(true);
  }

  protected import(): void {
    this.send(false);
  }

  protected reset(): void {
    this.table.set(null);
    this.fileName.set('');
    this.fileError.set('');
    this.mapping.set({});
    this.ticketValues.set({});
    this.statusValues.set({});
    this.preview.set(null);
    this.result.set(null);
    this.error.set('');
  }

  private send(dryRun: boolean): void {
    const built = this.built();
    if (!built || built.rows.length === 0) {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.participantService.import(this.eventId, built.rows, dryRun).subscribe({
      next: (res) => {
        this.busy.set(false);
        if (dryRun) {
          this.preview.set(res);
        } else {
          this.result.set(res);
        }
      },
      error: () => {
        this.busy.set(false);
        this.error.set($localize`:@@event.import.error.request:The import failed. Retrying is safe: participants already saved will be skipped.`);
      },
    });
  }
}

/** Text of the file: UTF-8, or Windows-1252 (Excel) when it is not. */
async function readText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('windows-1252').decode(buffer);
  }
}
