import type { CanDeactivateFn } from '@angular/router';

/** A page that may hold unsaved changes */
export interface LeavableComponent {
  /** True when the page can be left (nothing unsaved, or the user confirmed) */
  canLeave(): boolean | Promise<boolean>;
}

/** Asks the page before leaving it, so that unsaved changes are not lost by mistake */
export const unsavedChangesGuard: CanDeactivateFn<LeavableComponent> = (component) =>
  component?.canLeave ? component.canLeave() : true;
