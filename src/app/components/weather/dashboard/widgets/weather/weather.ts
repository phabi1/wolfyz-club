import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { DashboardService } from '../../../../../services/dashboard/dashboard.service';
import { GhostingLine } from '../../../../ui/ghosting/line/line';
import { weatherCode } from './weather-codes';

/** As served by the "weather" source of the API */
export interface WeatherData {
  current: { temperature: number; weather_code: number; wind_speed: number };
  daily: { date: string; weather_code: number; min: number; max: number }[];
}

/**
 * Weather of a place (settings location, latitude, longitude of the preset),
 * read from the "weather" source: now and the next days. Asks for a place when
 * none is set.
 */
@Component({
  selector: 'app-dashboard-widget-weather',
  imports: [DecimalPipe, GhostingLine, MatIconModule],
  templateUrl: './weather.html',
  styleUrl: './weather.css',
})
export class Weather {
  private readonly dashboardService = inject(DashboardService);

  readonly source = input<string>('weather');
  /** Name shown, e.g. the city */
  readonly location = input<string>('');
  readonly latitude = input<number | string | null>(null);
  readonly longitude = input<number | string | null>(null);

  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly weather = signal<WeatherData | null>(null);

  readonly configured = computed(
    () => isCoordinate(this.latitude()) && isCoordinate(this.longitude()),
  );
  readonly current = computed(() => {
    const current = this.weather()?.current;
    return current ? { ...current, ...weatherCode(current.weather_code) } : null;
  });
  readonly days = computed(() =>
    (this.weather()?.daily ?? []).map((day, index) => ({
      ...day,
      ...weatherCode(day.weather_code),
      name: index === 0 ? "Aujourd'hui" : dayName(day.date),
    })),
  );

  constructor() {
    effect((onCleanup) => {
      if (!this.configured()) {
        return;
      }
      this.loading.set(true);
      this.failed.set(false);
      const subscription = this.dashboardService
        .source<WeatherData>(this.source(), {
          latitude: String(this.latitude()),
          longitude: String(this.longitude()),
        })
        .subscribe({
          next: ({ data }) => {
            this.weather.set(data);
            this.loading.set(false);
          },
          error: () => {
            this.failed.set(true);
            this.loading.set(false);
          },
        });
      onCleanup(() => subscription.unsubscribe());
    });
  }
}

function isCoordinate(value: number | string | null): boolean {
  return value !== null && value !== '' && Number.isFinite(Number(value));
}

/** Short day name in French, e.g. "mer." */
function dayName(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'short' });
}
