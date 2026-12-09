import { GridsterItemConfig } from 'angular-gridster2';

/**
 * A widget of a dashboard, added from a preset; the id is unique in the
 * dashboard. Its type (the component) is that of the preset; its settings,
 * stored by the API, win over those of the preset (but its source).
 */
export type Widget = GridsterItemConfig & {
  id: string;
  preset: string;
  type: string;
  /** Default settings when added */
  settings: Record<string, any>;
  /** Settings the user may change (from the preset): none, not configurable */
  configurable?: string[];
};

/**
 * What a user adds to a dashboard: a widget type with its settings (from the
 * API, limited to the user's permissions).
 */
export interface WidgetPreset {
  preset: string;
  type: string;
  /** Default size when added */
  cols: number;
  rows: number;
  /** Default settings when added */
  settings: Record<string, any>;
  /** Settings the user may change on its widgets */
  configurable?: string[];
}
