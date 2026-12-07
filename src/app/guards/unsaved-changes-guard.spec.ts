import { unsavedChangesGuard, type LeavableComponent } from './unsaved-changes-guard';

describe('unsavedChangesGuard', () => {
  const run = (component: LeavableComponent | null) =>
    unsavedChangesGuard(component as LeavableComponent, null as never, null as never, null as never);

  it('asks the page', async () => {
    expect(await run({ canLeave: () => Promise.resolve(false) })).toBe(false);
    expect(await run({ canLeave: () => true })).toBe(true);
  });

  it('lets a page without unsaved changes go', () => {
    expect(run(null)).toBe(true);
  });
});
