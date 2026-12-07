import type { BadgeTone } from '../../components/ui/badge/badge';
import type { BadgeMapping } from '../../components/ui/datagrid/table/cell/badge/badge';

type StatusInfo = { label: string; color: BadgeTone };

/** Status of a participant: a cancelled one takes no place anymore. */
export const PARTICIPANT_STATUSES: BadgeMapping = {
  active: { label: $localize`:@@event.participant.status.active:Active`, color: 'success' },
  cancelled: { label: $localize`:@@event.participant.status.cancelled:Cancelled`, color: 'danger' },
};

/** Status of a registration (checkout): its payment. */
export const CHECKOUT_STATUSES: BadgeMapping = {
  pending: { label: $localize`:@@event.checkout.status.pending:Pending payment`, color: 'warning' },
  paid: { label: $localize`:@@event.checkout.status.paid:Paid`, color: 'success' },
  cancelled: { label: $localize`:@@event.checkout.status.cancelled:Cancelled`, color: 'danger' },
};

/** Participants registered before they had a status are active. */
export function participantStatus(status: string | null | undefined): StatusInfo {
  return PARTICIPANT_STATUSES[status || 'active'] ?? { label: String(status), color: 'neutral' };
}

export function checkoutStatus(status: string | null | undefined): StatusInfo | null {
  if (!status) {
    return null;
  }
  return CHECKOUT_STATUSES[status] ?? { label: status, color: 'neutral' };
}
