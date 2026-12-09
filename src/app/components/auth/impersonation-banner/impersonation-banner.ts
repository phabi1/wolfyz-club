import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../services/auth.service';

/**
 * Shown while an administrator is signed in as another user (impersonation),
 * with the way back to their own session.
 */
@Component({
  selector: 'app-auth-impersonation-banner',
  imports: [MatButtonModule, MatIconModule],
  template: `
    @if (authService.impersonator(); as impersonator) {
      <div
        class="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-2 text-sm text-amber-900 dark:text-amber-100"
        role="status"
      >
        <span class="flex items-center gap-2">
          <mat-icon aria-hidden="true">supervisor_account</mat-icon>
          <span i18n="@@auth.impersonation.banner">
            You are signed in as {{ authService.displayName() }}, by {{ impersonator.username || impersonator.id }}.
          </span>
        </span>
        <button type="button" mat-stroked-button (click)="stop()" i18n="@@auth.impersonation.stop">
          Stop the impersonation
        </button>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImpersonationBanner {
  readonly authService = inject(AuthService);

  stop(): void {
    this.authService.stopImpersonation();
  }
}
