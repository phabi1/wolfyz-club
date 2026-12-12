import { Component, effect, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { DashboardService } from '../../../../../services/dashboard/dashboard.service';
import { PeriodService } from '../../../../../services/membership/period.service';
import { DASHBOARD_SOURCE_PARAMS } from '../../../../ui/dashboard/widget-registry';

/**
 * Prints a period of the campaign of the page: the periods come from the
 * source of the preset (get-periods-for-print)
 */
@Component({
  selector: 'app-print-period',
  imports: [MatFormFieldModule, MatSelectModule, MatButtonModule, MatIconModule],
  templateUrl: './print-period.html',
  styleUrl: './print-period.css',
})
export class PrintPeriod {
  private readonly dashboardService = inject(DashboardService);
  private readonly periodService = inject(PeriodService);
  private readonly params = inject(DASHBOARD_SOURCE_PARAMS);

  readonly source = input.required<string>();

  periods = signal<{ value: number; label: string }[]>([]);

  value = signal<number | null>(null);

  constructor() {
    effect((onCleanup) => {
      const subscription = this.dashboardService
        .source<{ periods: { id: number; title: string }[] }>(this.source(), this.params)
        .subscribe({
          next: ({ data }) =>
            this.periods.set(data.periods.map((period) => ({ value: period.id, label: period.title }))),
          error: () => this.periods.set([]),
        });
      onCleanup(() => subscription.unsubscribe());
    });
  }

  onPeriodChange(event: { value: number }) {
    this.value.set(event.value);
  }

  print() {
    const value = this.value();
    const campaignId = Number(this.params['campaign_id']);
    if (value === null || !campaignId) {
      return;
    }

    this.periodService.print(campaignId, value).subscribe();
  }
}
