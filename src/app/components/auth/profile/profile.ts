import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

/**
 * The signed-in user: an avatar with their initials (the ID token has no
 * picture), their name (or email), the link to the settings and the logout
 * button.
 */
@Component({
  selector: 'app-auth-profile',
  imports: [MatButtonModule, MatIconModule, MatTooltipModule, RouterLink],
  template: `
    <div
      class="flex items-center gap-3 rounded-xl border border-(--mat-sys-outline-variant) bg-(--mat-sys-surface-container) px-3 py-2"
    >
      <div
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--mat-sys-primary) font-bold text-(--mat-sys-on-primary)"
        aria-hidden="true"
      >
        {{ initials() }}
      </div>
      <span class="min-w-0 flex-1 truncate text-sm font-semibold text-(--mat-sys-on-surface)" [title]="name()">{{
        name()
      }}</span>
      <a
        mat-icon-button
        routerLink="/settings"
        class="settings shrink-0 text-(--mat-sys-on-surface-variant)"
        [matTooltip]="settingsLabel"
        [attr.aria-label]="settingsLabel"
      >
        <mat-icon>settings</mat-icon>
      </a>
      <button
        type="button"
        mat-icon-button
        class="logout shrink-0 text-(--mat-sys-on-surface-variant)"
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
  readonly settingsLabel = $localize`:@@settings.title:Settings`;

  readonly name = this.authService.displayName;

  readonly initials = computed(() => initialsOf(this.name()));

  logout(): void {
    this.router.navigateByUrl('/auth/signout');
  }
}

/** First letters of the first two words of a name ("Jane Doe": "JD") */
export function initialsOf(name: string): string {
  return name
    .split(/[\s@._-]+/)
    .filter((word) => word !== '')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}
