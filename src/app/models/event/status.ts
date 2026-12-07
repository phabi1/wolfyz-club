export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

type StatusInfo = { label: string; tone: StatusTone };

/** Status of a participant: a cancelled one takes no place anymore. */
export const PARTICIPANT_STATUSES: Record<string, StatusInfo> = {
  active: { label: $localize`:@@event.participant.status.active:Active`, tone: 'success' },
  cancelled: { label: $localize`:@@event.participant.status.cancelled:Cancelled`, tone: 'danger' },
};

/** Status of a registration (checkout): its payment. */
export const CHECKOUT_STATUSES: Record<string, StatusInfo> = {
  pending: { label: $localize`:@@event.checkout.status.pending:Pending payment`, tone: 'warning' },
  paid: { label: $localize`:@@event.checkout.status.paid:Paid`, tone: 'success' },
  cancelled: { label: $localize`:@@event.checkout.status.cancelled:Cancelled`, tone: 'danger' },
};

/** Participants registered before they had a status are active. */
export function participantStatus(status: string | null | undefined): StatusInfo {
  return PARTICIPANT_STATUSES[status || 'active'] ?? { label: String(status), tone: 'neutral' };
}

export function checkoutStatus(status: string | null | undefined): StatusInfo | null {
  if (!status) {
    return null;
  }
  return CHECKOUT_STATUSES[status] ?? { label: status, tone: 'neutral' };
}
