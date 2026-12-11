import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../../services/auth.service';

/**
 * Sign in page, outside isLoggedGuard: sends the user to the identity
 * provider, back to the home page once signed in.
 */
@Component({
  selector: 'app-pages-auth-signin',
  imports: [MatButtonModule],
  templateUrl: './signin.html',
  styleUrl: './signin.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Signin {
  private readonly authService = inject(AuthService);

  async signin() {
    try {
      // Loads the discovery document (authorization endpoint) when opened directly.
      await this.authService.init();
    } catch {
      // Identity provider unreachable: the redirect below fails the same way.
    }
    this.authService.login('/');
  }
}
