import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AuthService } from '../../../services/auth.service';

/**
 * The signed-in user: an avatar with their initials (the ID token has no
 * picture) and their name (or email).
 */
@Component({
  selector: 'app-auth-profile',
  template: `
    <div class="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2">
      <div
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-600 font-bold text-white"
        aria-hidden="true"
      >
        {{ initials() }}
      </div>
      <span class="truncate text-sm font-semibold text-slate-100" [title]="name()">{{ name() }}</span>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile {
  private readonly authService = inject(AuthService);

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
}
