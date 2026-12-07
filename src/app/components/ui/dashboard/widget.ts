import { GridsterItemConfig } from 'angular-gridster2';

/** A widget of a dashboard; the id is unique in the dashboard. */
export type Widget = GridsterItemConfig & { id: string; type: string; settings: Record<string, any> };

/** A widget type a dashboard can show (from the API, limited to the user's permissions). */
export interface WidgetType {
  type: string;
  /** Default size when added */
  cols: number;
  rows: number;
  /** Default settings when added */
  settings: Record<string, any>;
}
