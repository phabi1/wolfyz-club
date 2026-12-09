import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../../services/auth.service';

/** Greets the signed-in user by their first name (one row of the grid). */
@Component({
  selector: 'app-dashboard-widget-welcome',
  imports: [MatIconModule],
  templateUrl: './welcome.html',
  styleUrls: ['./welcome.css'],
})
export class Welcome {
  readonly name = inject(AuthService).firstName;
}
