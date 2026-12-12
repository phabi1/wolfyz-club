import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ArcElement, Chart, Legend, PieController, Tooltip } from 'chart.js';
import { DashboardService } from '../../../../../services/dashboard/dashboard.service';
import { ThemeService } from '../../../../../services/ui/theme.service';
import { DASHBOARD_SOURCE_PARAMS } from '../../../../ui/dashboard/widget-registry';

Chart.register(PieController, ArcElement, Tooltip, Legend);

const GENDERS: { key: string; label: string; color: string }[] = [
  {
    key: 'male',
    label: $localize`:@@membership.subscriptions.member.gender.male:Male`,
    color: '#0891b2',
  },
  {
    key: 'female',
    label: $localize`:@@membership.subscriptions.member.gender.female:Female`,
    color: '#f9a8d4',
  },
  {
    key: 'other',
    label: $localize`:@@membership.subscriptions.member.gender.other:Other`,
    color: '#94a3b8',
  },
];

@Component({
  selector: 'app-gender-distribution',
  imports: [],
  templateUrl: './gender-distribution.html',
  styleUrls: ['./gender-distribution.css'],
})
export class GenderDistribution {
  private readonly dashboardService = inject(DashboardService);
  private readonly params = inject(DASHBOARD_SOURCE_PARAMS);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly dark = inject(ThemeService).dark;
  private chart: Chart<'pie'> | null = null;
  /** Theme the chart was drawn for (drawn again when it changes: a canvas cannot follow the CSS) */
  private chartDark = false;

  /** Source of the preset (subscriptions-by-gender) */
  readonly source = input.required<string>();

  readonly loading = signal(true);
  readonly counts = signal<Record<string, number>>({});
  readonly total = computed(() =>
    Object.values(this.counts()).reduce((sum, value) => sum + (value ?? 0), 0),
  );

  constructor() {
    effect((onCleanup) => {
      this.loading.set(true);
      const subscription = this.dashboardService
        .source<{ counts: Record<string, number> }>(this.source(), this.params)
        .subscribe({
          next: ({ data }) => {
            this.counts.set(data.counts);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
      onCleanup(() => subscription.unsubscribe());
    });

    effect(() => {
      const canvas = this.canvas()?.nativeElement;
      const counts = this.counts();
      const dark = this.dark();

      if (this.chart && (this.chart.canvas !== canvas || this.chartDark !== dark)) {
        this.chart.destroy();
        this.chart = null;
      }
      if (!canvas || this.total() === 0) {
        return;
      }

      // "other" is only displayed when at least one member has this gender
      const genders = GENDERS.filter((g) => g.key !== 'other' || (counts[g.key] ?? 0) > 0);
      const data = {
        labels: genders.map((g) => g.label),
        datasets: [
          {
            data: genders.map((g) => counts[g.key] ?? 0),
            backgroundColor: genders.map((g) => g.color),
            // The surface of the widget between the slices
            borderColor: dark ? '#0f172a' : '#ffffff',
            borderWidth: 2,
          },
        ],
      };

      if (this.chart) {
        this.chart.data = data;
        this.chart.update();
        return;
      }

      this.chartDark = dark;
      this.chart = new Chart(canvas, {
        type: 'pie',
        data,
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { color: dark ? '#cbd5e1' : '#475569' } },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const value = ctx.parsed;
                  const percent = Math.round((value / this.total()) * 100);
                  return ` ${ctx.label}: ${value} (${percent}%)`;
                },
              },
            },
          },
        },
      });
    });

    inject(DestroyRef).onDestroy(() => this.chart?.destroy());
  }
}
