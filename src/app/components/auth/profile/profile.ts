import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { ThemeMode, ThemeService } from '../../../services/ui/theme.service';

/**
 * The signed-in user: an avatar with their initials (the ID token has no
 * picture), their name (or email), the choice of the theme and the logout
 * button.
 */
@Component({
  selector: 'app-auth-profile',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, MatTooltipModule],
  template: `
    <div
      class="flex items-center gap-3 rounded-xl border border-(--mat-sys-outline-variant) bg-(--mat-sys-surface-container) px-3 py-2"
    >
      <div
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-600 font-bold text-white"
        aria-hidden="true"
      >
        {{ initials() }}
      </div>
      <span class="min-w-0 flex-1 truncate text-sm font-semibold text-(--mat-sys-on-surface)" [title]="name()">{{
        name()
      }}</span>
      <button
        type="button"
        mat-icon-button
        class="theme shrink-0 text-(--mat-sys-on-surface-variant)"
        [matMenuTriggerFor]="themes"
        [matTooltip]="themeLabel"
        [attr.aria-label]="themeLabel"
      >
        <mat-icon>{{ current().icon }}</mat-icon>
      </button>
      <mat-menu #themes="matMenu">
        @for (theme of themeChoices; track theme.mode) {
          <button
            mat-menu-item
            type="button"
            role="menuitemradio"
            [attr.aria-checked]="theme.mode === mode()"
            (click)="themeService.set(theme.mode)"
          >
            <mat-icon>{{ theme.icon }}</mat-icon>
            <span>{{ theme.label }}</span>
            @if (theme.mode === mode()) {
              <mat-icon class="ml-auto">check</mat-icon>
            }
          </button>
        }
      </mat-menu>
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

  protected readonly themeService = inject(ThemeService);

  readonly logoutLabel = $localize`:@@common.button.logout:Logout`;
  readonly themeLabel = $localize`:@@theme.choose:Theme`;

  /** The choices of theme, with their icon */
  readonly themeChoices: { mode: ThemeMode; label: string; icon: string }[] = [
    { mode: 'light', label: $localize`:@@theme.light:Light`, icon: 'light_mode' },
    { mode: 'dark', label: $localize`:@@theme.dark:Dark`, icon: 'dark_mode' },
    { mode: 'system', label: $localize`:@@theme.system:System`, icon: 'brightness_auto' },
  ];
  readonly mode = this.themeService.mode;
  readonly current = computed(
    () => this.themeChoices.find((theme) => theme.mode === this.mode()) ?? this.themeChoices[2],
  );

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
