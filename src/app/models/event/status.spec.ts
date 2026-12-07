import { checkoutStatus, participantStatus } from './status';

describe('event statuses', () => {
  it('colours the participant status', () => {
    expect(participantStatus('active')).toEqual({ label: 'Active', tone: 'success' });
    expect(participantStatus('cancelled')).toEqual({ label: 'Cancelled', tone: 'danger' });
    // Registered before participants had a status.
    expect(participantStatus(undefined)).toEqual({ label: 'Active', tone: 'success' });
  });

  it('colours the registration status', () => {
    expect(checkoutStatus('pending')).toEqual({ label: 'Pending payment', tone: 'warning' });
    expect(checkoutStatus('paid')).toEqual({ label: 'Paid', tone: 'success' });
    expect(checkoutStatus('cancelled')).toEqual({ label: 'Cancelled', tone: 'danger' });
    expect(checkoutStatus('refunded')).toEqual({ label: 'refunded', tone: 'neutral' });
    expect(checkoutStatus(null)).toBeNull();
  });
});
