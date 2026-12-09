import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { Widget, WidgetPreset } from '../../components/ui/dashboard/widget';
import { ConfigService } from '../config.service';

/** A dashboard as the API serves it. */
export interface DashboardLayout {
  name: string;
  widgets: Widget[];
  /** True when the user customized the default layout */
  customized: boolean;
  /** Presets the user can add */
  catalog: WidgetPreset[];
}

/**
 * Dashboards of the club: the default layout is stored by the API, each user
 * can customize theirs.
 */
@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly httpClient = inject(HttpClient);
  private readonly endpoint = inject(ConfigService).get('api.endpoint') + '/dashboards';

  /** The dashboard of the current user (their layout or the default one) */
  get(name: string): Observable<DashboardLayout> {
    return this.httpClient.get<DashboardLayout>(`${this.endpoint}/${name}`);
  }

  saveMine(name: string, widgets: Widget[]): Observable<DashboardLayout> {
    return this.httpClient.put<DashboardLayout>(`${this.endpoint}/${name}/me`, {
      widgets: widgets.map(toPayload),
    });
  }

  /** Back to the default layout */
  resetMine(name: string): Observable<DashboardLayout> {
    return this.httpClient.delete<DashboardLayout>(`${this.endpoint}/${name}/me`);
  }

  /** The default layout (permission dashboard.edit) */
  getDefault(name: string): Observable<DashboardLayout> {
    return this.httpClient.get<DashboardLayout>(`${this.endpoint}/${name}/default`);
  }

  saveDefault(name: string, widgets: Widget[]): Observable<DashboardLayout> {
    return this.httpClient.put<DashboardLayout>(`${this.endpoint}/${name}/default`, {
      widgets: widgets.map(toPayload),
    });
  }

  /** Data of a widget, read from the source of its preset */
  source<T>(name: string, params: Record<string, string | number> = {}): Observable<{ data: T }> {
    return this.httpClient.get<{ data: T }>(`${this.endpoint}/sources/${name}`, { params });
  }
}

/**
 * Only the fields the API stores (gridster adds its own to the items); the
 * type comes from the preset.
 */
function toPayload(widget: Widget) {
  return {
    id: widget.id,
    preset: widget.preset,
    x: widget.x,
    y: widget.y,
    cols: widget.cols,
    rows: widget.rows,
    settings: widget.settings ?? {},
  };
}
