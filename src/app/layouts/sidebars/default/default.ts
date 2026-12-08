import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import type { NavItem } from '../../../components/ui/navbar/nav-item';
import { Profile } from '../../../components/auth/profile/profile';
import { Navbar } from '../../../components/ui/navbar/navbar';
import { AuthService } from '../../../services/auth.service';
import { allowedGroups, DEFAULT_GROUPS } from './links';

@Component({
  selector: 'app-layout-sidebar-default',
  imports: [Navbar, Profile],
  templateUrl: './default.html',
  styleUrl: './default.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Default {
  private readonly authService = inject(AuthService);

  /** Groups of the links the user's permissions give access to. */
  readonly links = computed<NavItem[]>(() => {
    this.authService.permissions();
    return allowedGroups(DEFAULT_GROUPS, (...anyOf) => this.authService.hasPermission(...anyOf));
  });
}
