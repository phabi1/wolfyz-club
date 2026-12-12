import { REQUEST_STATUS_TABS, toConditions } from './list';

describe('membership request list', () => {
  it('turns the grid filters into API conditions', () => {
    expect(
      toConditions({
        status: 'paid',
        search: '',
        id: { min: 3, max: '' },
        created_at: { from: '2026-09-01', to: '' },
      }),
    ).toEqual({
      status: { eq: 'paid' },
      id: { gte: 3 },
      created_at: { gte: '2026-09-01' },
    });
  });

  it('has a tab for every request first', () => {
    expect(REQUEST_STATUS_TABS[0].value).toBe('');
    expect(REQUEST_STATUS_TABS.map((tab) => tab.value)).toContain('pending');
  });
});
