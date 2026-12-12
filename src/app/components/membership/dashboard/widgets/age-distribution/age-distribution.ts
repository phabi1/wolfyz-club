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
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js';
import { DashboardService } from '../../../../../services/dashboard/dashboard.service';
import { ThemeService } from '../../../../../services/ui/theme.service';
import { formatDate } from '../../../../../utils/date';
import { DASHBOARD_SOURCE_PARAMS } from '../../../../ui/dashboard/widget-registry';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

// Single series: one hue (validated against the surface), recessive axes; a
// canvas cannot follow the CSS theme: colors by theme
const COLORS = {
  light: { bar: '#257de0', barHover: '#1c64b8', grid: '#e7e7e7', tick: '#64748b' },
  dark: { bar: '#60a5fa', barHover: '#93c5fd', grid: '#334155', tick: '#94a3b8' },
};

type AgeBar = { age: number; count: number };

/** Data of the source (subscriptions-by-age) */
export type AgeDistributionData = {
  /** Date the ages are computed at (YYYY-MM-DD) */
  reference_date: string;
  /** age -> number of members */
  ages: Record<string, number>;
  /** members without a usable birthdate */
  unknown: number;
};

@Component({
  selector: 'app-age-distribution',
  imports: [],
  templateUrl: './age-distribution.html',
  styleUrls: ['./age-distribution.css'],
})
export class AgeDistribution {
  private readonly dashboardService = inject(DashboardService);
  private readonly params = inject(DASHBOARD_SOURCE_PARAMS);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly dark = inject(ThemeService).dark;
  private chart: Chart<'bar'> | null = null;
  /** Theme the chart was drawn for (drawn again when it changes) */
  private chartDark = false;

  /** Source of the preset (subscriptions-by-age) */
  readonly source = input.required<string>();

  readonly loading = signal(true);
  readonly error = signal(false);
  readonly data = signal<AgeDistributionData | null>(null);

  /** One bar per year between the youngest and the oldest, gaps filled with 0 */
  readonly bars = computed<AgeBar[]>(() => {
    const ages = Object.entries(this.data()?.ages ?? {})
      .map(([age, count]) => ({ age: +age, count: +count }))
      .filter((bar) => Number.isFinite(bar.age) && bar.count > 0);
    if (!ages.length) {
      return [];
    }
    const byAge = new Map(ages.map((bar) => [bar.age, bar.count]));
    const min = Math.min(...byAge.keys());
    const max = Math.max(...byAge.keys());
    return Array.from({ length: max - min + 1 }, (_, i) => ({
      age: min + i,
      count: byAge.get(min + i) ?? 0,
    }));
  });

  readonly total = computed(() => this.bars().reduce((sum, bar) => sum + bar.count, 0));
  readonly unknown = computed(() => this.data()?.unknown ?? 0);
  readonly referenceDate = computed(() => {
    const value = this.data()?.reference_date;
    return value ? formatDate(value) : '';
  });

  readonly median = computed<number | null>(() => {
    const total = this.total();
    if (!total) {
      return null;
    }
    const middle = Math.ceil(total / 2);
    let seen = 0;
    for (const bar of this.bars()) {
      seen += bar.count;
      if (seen >= middle) {
        return bar.age;
      }
    }
    return null;
  });

  readonly minors = computed(() =>
    this.bars()
      .filter((bar) => bar.age < 18)
      .reduce((sum, bar) => sum + bar.count, 0),
  );

  /** Only non-empty ages, for the accessible table */
  readonly rows = computed(() => this.bars().filter((bar) => bar.count > 0));

  constructor() {
    effect((onCleanup) => {
      this.loading.set(true);
      this.error.set(false);
      const subscription = this.dashboardService
        .source<AgeDistributionData>(this.source(), this.params)
        .subscribe({
          next: ({ data }) => {
            this.data.set(data);
            this.loading.set(false);
          },
          error: () => {
            this.error.set(true);
            this.loading.set(false);
          },
        });
      onCleanup(() => subscription.unsubscribe());
    });

    effect(() => {
      const canvas = this.canvas()?.nativeElement;
      const bars = this.bars();
      const dark = this.dark();
      const colors = dark ? COLORS.dark : COLORS.light;

      if (this.chart && (this.chart.canvas !== canvas || this.chartDark !== dark)) {
        this.chart.destroy();
        this.chart = null;
      }
      if (!canvas || !bars.length) {
        return;
      }

      const data = {
        labels: bars.map((bar) => String(bar.age)),
        datasets: [
          {
            data: bars.map((bar) => bar.count),
            backgroundColor: colors.bar,
            hoverBackgroundColor: colors.barHover,
            // Rounded data-end, square at the baseline
            borderRadius: { topLeft: 4, topRight: 4, bottomLeft: 0, bottomRight: 0 },
            borderSkipped: false as const,
            maxBarThickness: 24,
            barPercentage: 0.85,
            categoryPercentage: 1,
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
        type: 'bar',
        data,
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 300 },
          // Hover anywhere in the age column, not only on the bar itself
          interaction: { mode: 'index', intersect: false },
          scales: {
            x: {
              title: { display: true, text: 'Âge (ans)', color: colors.tick },
              grid: { display: false },
              border: { color: colors.grid },
              ticks: { color: colors.tick, autoSkip: true, maxRotation: 0 },
            },
            y: {
              beginAtZero: true,
              grid: { color: colors.grid },
              border: { display: false },
              ticks: { color: colors.tick, precision: 0 },
            },
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              displayColors: false,
              callbacks: {
                title: (items) => `${items[0]?.label} ans`,
                label: (ctx) => {
                  const value = ctx.parsed.y ?? 0;
                  const percent = this.total() ? Math.round((value / this.total()) * 100) : 0;
                  return `${value} adhérent${value > 1 ? 's' : ''} (${percent} %)`;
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
