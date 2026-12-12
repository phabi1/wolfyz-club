import { Component, effect, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../../../services/dashboard/dashboard.service';
import { DASHBOARD_SOURCE_PARAMS } from '../../../ui/dashboard/widget-registry';
import { Card } from '../../../ui/dashboard/widgets/card/card';
import { GhostingRectangle } from '../../../ui/ghosting/rectangle/rectangle';
import { AmountPipe } from '../../../../pipes/amount-pipe';
import { injectSectionUrl } from '../../../../utils/route';

/** Amount of all the payments, read from the source of the preset (bank-amount) */
@Component({
  selector: 'app-dashboard-widget-bank-amount',
  imports: [GhostingRectangle, Card, MatButtonModule, RouterLink, AmountPipe],
  templateUrl: './bank-amount.html',
  styleUrls: ['./bank-amount.css'],
})
export class BankAmount {
  readonly section = injectSectionUrl();
  private readonly dashboardService = inject(DashboardService);
  private readonly params = inject(DASHBOARD_SOURCE_PARAMS);

  readonly source = input.required<string>();

  loading = signal(true);
  amount = signal(0);

  constructor() {
    effect((onCleanup) => {
      this.loading.set(true);
      const subscription = this.dashboardService
        .source<{ value: number }>(this.source(), this.params)
        .subscribe({
          next: ({ data }) => {
            this.amount.set(data.value);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
      onCleanup(() => subscription.unsubscribe());
    });
  }
}
