import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

/**
 * The roles of the club (ids of the auth service), the most important first:
 * the first one the user has is shown under their name.
 */
const ROLE_LABELS: [string, string][] = [
  ['admin', $localize`:@@role.admin:Administrator`],
  ['bureau', $localize`:@@role.bureau:Board member`],
  ['secretaire', $localize`:@@role.secretaire:Secretary`],
  ['tresorier', $localize`:@@role.tresorier:Treasurer`],
  ['evenements', $localize`:@@role.evenements:Events manager`],
  ['encadrant', $localize`:@@role.encadrant:Coach`],
];

/**
 * The signed-in user, at the bottom of the menu: an avatar with their
 * initials (the ID token has no picture), their name (or email) and their
 * role; a menu for the settings, the appearance and the logout.
 */
@Component({
  selector: 'app-auth-profile',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, RouterLink],
  template: `
    <div class="profile">
      <div class="avatar" aria-hidden="true">{{ initials() }}</div>
      <div class="who">
        <span class="name" [title]="name()">{{ name() }}</span>
        @if (role(); as role) {
          <span class="role">{{ role }}</span>
        }
      </div>
      <button
        type="button"
        mat-icon-button
        class="more"
        [matMenuTriggerFor]="menu"
        [attr.aria-label]="menuLabel"
      >
        <mat-icon>more_vert</mat-icon>
      </button>
    </div>

    <mat-menu #menu="matMenu" xPosition="before" yPosition="above">
      <a mat-menu-item class="settings" routerLink="/settings">
        <mat-icon aria-hidden="true">settings</mat-icon>
        <span>{{ settingsLabel }}</span>
      </a>
      <a mat-menu-item class="appearance" routerLink="/settings/appearance">
        <mat-icon aria-hidden="true">palette</mat-icon>
        <span>{{ appearanceLabel }}</span>
      </a>
      <button type="button" mat-menu-item class="logout" (click)="logout()">
        <mat-icon aria-hidden="true">logout</mat-icon>
        <span>{{ logoutLabel }}</span>
      </button>
    </mat-menu>
  `,
  styles: `
    .profile {
      display: flex;
      align-items: center;
      gap: 0.625rem;
      padding: 0.5rem 0.25rem 0.5rem 0.625rem;
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: min(var(--app-radius), 0.875rem);
    }

    .avatar {
      display: grid;
      flex-shrink: 0;
      place-items: center;
      width: 2.25rem;
      height: 2.25rem;
      border-radius: 9999px;
      background: var(--app-accent-start);
      color: var(--app-accent-text);
      font-size: 0.8rem;
      font-weight: 700;
    }

    .who {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
    }

    .name {
      overflow: hidden;
      font-size: 0.875rem;
      font-weight: 600;
      white-space: nowrap;
      text-overflow: ellipsis;
      color: var(--mat-sys-on-surface);
    }

    .role {
      overflow: hidden;
      font-size: 0.75rem;
      white-space: nowrap;
      text-overflow: ellipsis;
      color: var(--mat-sys-on-surface-variant);
    }

    .more {
      flex-shrink: 0;
      color: var(--mat-sys-on-surface-variant);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly logoutLabel = $localize`:@@common.button.logout:Logout`;
  readonly settingsLabel = $localize`:@@settings.title:Settings`;
  readonly appearanceLabel = $localize`:@@appearance.title:Appearance`;
  readonly menuLabel = $localize`:@@profile.menu:Account menu`;

  readonly name = this.authService.displayName;

  readonly initials = computed(() => initialsOf(this.name()));

  readonly role = computed(() => roleLabel(this.authService.roles()));

  logout(): void {
    this.router.navigateByUrl('/auth/signout');
  }
}

/** The label of the most important role among those given, null when none is known */
export function roleLabel(roles: string[]): string | null {
  return ROLE_LABELS.find(([id]) => roles.includes(id))?.[1] ?? null;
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
