import { createEmptyParticipantField, ParticipantField } from '../../../../models/event/participant-field';
import type { Ticket } from '../../../../models/event/ticket';
import { parseCsv } from '../../../../utils/csv';
import { buildImport, distinctValues, guessMapping, guessStatuses, guessTickets, importTargets } from './mapping';

// Extract of a HelloAsso export.
const CSV = [
  "Référence commande;Date de la commande;Statut de la commande;Nom adhérent;Prénom adhérent;Carte d'adhérent;Nom payeur;Prénom payeur;Email payeur;Raison sociale;Moyen de paiement;Tarif;Montant tarif;Code Promo;Montant code promo;Téléphone;Genre;Date de naissance;Rue;Code postal;Commune;Attestation médicale;Inscription;Droit à l'image;Autorisation de sortie;Commentaires (Hors ligne)",
  '100000001;02/12/2026 21:37;Validé;MARTIN;"Lina ";;MARTIN;Sarah;payer@example.test;;Carte bancaire;Non adhérent;50,00;;;+33700000000;Féminin;27/02/2021;5 rue X;75000;Villeneuve;https://x;https://y;Oui;Non;',
  '100000002;02/12/2026 16:27;Validé;"DURAND ";"Hugo ";;DURAND;Hélène;other@example.test;;Carte bancaire;Adhérent;25,00;;;0600000000;Masculin;04/12/2019;;;;;;;;',
  '199000000;02/12/2026 16:27;Annulé;DOE;John;;DOE;Jane;doe@example.test;;Carte bancaire;Adhérent;25,00;;;0600000000;Masculin;04/12/2019;;;;;;;;',
].join('\r\n');

const tickets: Ticket[] = [
  { id: 1, title: 'Adhérent', amount: 2500, participant_nb: 0, participant_max: 0, member_only: true, weight: 0 },
  { id: 2, title: 'Non adhérent', amount: 5000, participant_nb: 0, participant_max: 0, member_only: false, weight: 1 },
];

function field(data: Partial<ParticipantField>): ParticipantField {
  return { ...createEmptyParticipantField(), ...data };
}

const fields = [
  field({ id: 7, label: 'Téléphone', type: 'phone', tickets: ['1', '2'] }),
  field({ id: 8, label: 'Date de naissance', type: 'date', tickets: ['1', '2'] }),
  field({ id: 9, label: "Droit à l'image", type: 'boolean', tickets: ['2'] }),
  field({ id: 10, label: 'Certificat', type: 'file', tickets: ['2'] }),
];

describe('event participants import mapping', () => {
  it('reads a HelloAsso export', () => {
    const table = parseCsv(CSV);
    const targets = importTargets(fields);
    const mapping = guessMapping(targets, table.headers);
    const column = (key: string) => table.headers[mapping[key] as number];

    expect(table.rows.length).toBe(3);
    expect(column('firstname')).toBe('Prénom adhérent');
    expect(column('lastname')).toBe('Nom adhérent');
    expect(column('ticket')).toBe('Tarif');
    expect(column('reference')).toBe('Référence commande');
    expect(column('status')).toBe('Statut de la commande');
    expect(column('paid_at')).toBe('Date de la commande');
    expect(column('payer_firstname')).toBe('Prénom payeur');
    expect(column('payer_lastname')).toBe('Nom payeur');
    expect(column('payer_email')).toBe('Email payeur');
    // The phone of a HelloAsso export is the payer's.
    expect(column('payer_phone')).toBe('Téléphone');
    expect(mapping['field:7']).toBeNull();
    expect(column('field:8')).toBe('Date de naissance');
    expect(column('field:9')).toBe("Droit à l'image");
    expect(targets.some((t) => t.key === 'field:10')).toBe(false);

    const ticketValues = guessTickets(distinctValues(table, mapping['ticket']), tickets);
    expect(ticketValues).toEqual({ 'Non adhérent': 2, Adhérent: 1 });
    const statusValues = guessStatuses(distinctValues(table, mapping['status']));
    expect(statusValues).toEqual({ Validé: 'paid', Annulé: 'skip' });

    const built = buildImport(table, targets, { mapping, ticketValues, fixedTicketId: null, statusValues });
    expect(built.ignored).toBe(1);
    expect(built.sourceIndexes).toEqual([0, 1]);
    expect(built.rows[0]).toEqual({
      reference: '100000001',
      firstname: 'Lina',
      lastname: 'MARTIN',
      ticket_id: 2,
      fields: { '8': '2021-02-27', '9': true },
      status: 'paid',
      paid_at: Math.floor(new Date(2026, 11, 2, 21, 37).getTime() / 1000),
      payer: { firstname: 'Sarah', lastname: 'MARTIN', email: 'payer@example.test', phone: '+33700000000' },
    });
    // The image right is only asked for the "Non adhérent" ticket.
    expect(built.rows[1].fields).toEqual({ '8': '2019-12-04' });
  });

  it('uses the chosen ticket when no column gives it', () => {
    const table = parseCsv('Prénom,Nom\nAda,Lovelace\n');
    const targets = importTargets([]);
    const mapping = guessMapping(targets, table.headers);

    const built = buildImport(table, targets, { mapping, ticketValues: {}, fixedTicketId: 1, statusValues: {} });
    expect(built.rows[0]).toMatchObject({ firstname: 'Ada', lastname: 'Lovelace', ticket_id: 1, status: 'paid', reference: null });
  });
});
