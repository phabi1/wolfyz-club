import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { GhostingRectangle } from '../../../ghosting/rectangle/rectangle';
import { GhostingLine } from '../../../ghosting/line/line';

/** Colors of a total: its badge (text, background, border) */
export const TOTAL_COLORS = {
  blue: { fg: '#1d4ed8', bg: '#dbeafe', border: '#bfdbfe' },
  sky: { fg: '#0369a1', bg: '#e0f2fe', border: '#bae6fd' },
  green: { fg: '#047857', bg: '#d1fae5', border: '#a7f3d0' },
  amber: { fg: '#b45309', bg: '#fef3c7', border: '#fde68a' },
  red: { fg: '#b91c1c', bg: '#fee2e2', border: '#fecaca' },
  violet: { fg: '#6d28d9', bg: '#ede9fe', border: '#ddd6fe' },
  slate: { fg: '#334155', bg: '#f1f5f9', border: '#e2e8f0' },
} as const;

export type TotalColor = keyof typeof TOTAL_COLORS;

/**
 * A count with its title. With an icon (Material Icons name), the icon fills
 * the badge and the count is shown large; without, the badge shows the
 * count. The color is one of TOTAL_COLORS (sky otherwise).
 */
@Component({
  selector: 'app-ui-dashboard-widget-total-widget',
  imports: [GhostingRectangle, GhostingLine, MatIconModule],
  templateUrl: './total-widget.html',
  styleUrls: ['./total-widget.css'],
  host: {
    '[style.--total-fg]': 'palette().fg',
    '[style.--total-bg]': 'palette().bg',
    '[style.--total-border]': 'palette().border',
  },
})
export class TotalWidget {
  loading = input<boolean>(false);
  count = input.required<number>();
  title = input.required<string>();
  subtitle = input<string>('');
  icon = input<string>('');
  color = input<string>('sky');

  readonly palette = computed(() => TOTAL_COLORS[this.color() as TotalColor] ?? TOTAL_COLORS.sky);
}
