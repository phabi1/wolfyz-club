import { checkoutStatus, participantStatus } from './status';

describe('event statuses', () => {
  it('colours the participant status', () => {
    expect(participantStatus('active')).toEqual({ label: 'Active', color: 'success' });
    expect(participantStatus('cancelled')).toEqual({ label: 'Cancelled', color: 'danger' });
    // Registered before participants had a status.
    expect(participantStatus(undefined)).toEqual({ label: 'Active', color: 'success' });
  });

  it('colours the registration status', () => {
    expect(checkoutStatus('pending')).toEqual({ label: 'Pending payment', color: 'warning' });
    expect(checkoutStatus('paid')).toEqual({ label: 'Paid', color: 'success' });
    expect(checkoutStatus('cancelled')).toEqual({ label: 'Cancelled', color: 'danger' });
    expect(checkoutStatus('refunded')).toEqual({ label: 'refunded', color: 'neutral' });
    expect(checkoutStatus(null)).toBeNull();
  });
});
