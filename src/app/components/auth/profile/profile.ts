import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

/**
 * The signed-in user: an avatar with their initials (the ID token has no
 * picture), their name (or email) and the logout button.
 */
@Component({
  selector: 'app-auth-profile',
  imports: [MatButtonModule, MatIconModule, MatTooltipModule],
  template: `
    <div class="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2">
      <div
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-600 font-bold text-white"
        aria-hidden="true"
      >
        {{ initials() }}
      </div>
      <span class="min-w-0 flex-1 truncate text-sm font-semibold text-slate-100" [title]="name()">{{
        name()
      }}</span>
      <button
        type="button"
        mat-icon-button
        class="shrink-0 text-slate-300"
        [matTooltip]="logoutLabel"
        [attr.aria-label]="logoutLabel"
        (click)="logout()"
      >
        <mat-icon>logout</mat-icon>
      </button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly logoutLabel = $localize`:@@common.button.logout:Logout`;

  readonly name = this.authService.displayName;

  /** First letters of the first two words of the name ("Jane Doe": "JD") */
  readonly initials = computed(() =>
    this.name()
      .split(/[\s@._-]+/)
      .filter((word) => word !== '')
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase(),
  );

  logout(): void {
    this.router.navigateByUrl('/logout');
  }
}
