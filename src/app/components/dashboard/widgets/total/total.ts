import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { TotalWidget } from '../../../ui/dashboard/widgets/total/total-widget';
import { DashboardService } from '../../../../services/dashboard/dashboard.service';
import { DASHBOARD_SOURCE_PARAMS } from '../../../ui/dashboard/widget-registry';
import { resolveWidgetUrl } from '../widget-url';

/**
 * A count read from a dashboard source (settings.source of the preset), with
 * the parameters of the page (e.g. its campaign) and the filters of the preset
 * (e.g. the status of the requests; the source ignores those it does not
 * allow). Title, icon and color come from the settings of the preset too; with
 * a url (see resolveWidgetUrl), the widget is a link.
 */
@Component({
  selector: 'app-dashboard-widget-total',
  imports: [NgTemplateOutlet, TotalWidget, RouterLink],
  templateUrl: './total.html',
  styleUrl: './total.css',
})
export class Total {
  private readonly dashboardService = inject(DashboardService);
  private readonly params = inject(DASHBOARD_SOURCE_PARAMS);
  private readonly router = inject(Router);

  readonly title = input<string>('');
  /** Material Icons name */
  readonly icon = input<string>('');
  /** One of TOTAL_COLORS */
  readonly color = input<string>('sky');
  readonly source = input.required<string>();
  /** Sent to the source with the parameters of the page (which win) */
  readonly filters = input<Record<string, string | number>>({});
  readonly url = input<string | null>('');

  readonly loading = signal(true);
  readonly value = signal(0);
  readonly link = computed(() => resolveWidgetUrl(this.url(), this.params, this.router));

  constructor() {
    effect((onCleanup) => {
      this.loading.set(true);
      const subscription = this.dashboardService
        .source<{ value: number }>(this.source(), { ...this.filters(), ...this.params })
        .subscribe({
          next: ({ data }) => {
            this.value.set(data.value);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
      onCleanup(() => subscription.unsubscribe());
    });
  }
}
