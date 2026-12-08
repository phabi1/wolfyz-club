import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import type { NavItem } from '../../../components/ui/navbar/nav-item';
import { Navbar } from '../../../components/ui/navbar/navbar';
import { AuthService } from '../../../services/auth.service';
import { allowedLinks, DEFAULT_LINKS } from './links';

@Component({
  selector: 'app-layout-sidebar-default',
  imports: [Navbar],
  templateUrl: './default.html',
  styleUrl: './default.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Default {
  private readonly authService = inject(AuthService);

  /** Links the user's permissions give access to. */
  readonly links = computed<NavItem[]>(() => {
    this.authService.permissions();
    return allowedLinks(DEFAULT_LINKS, (...anyOf) => this.authService.hasPermission(...anyOf));
  });
}
