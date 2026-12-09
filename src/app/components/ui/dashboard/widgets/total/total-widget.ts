import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { GhostingRectangle } from '../../../ghosting/rectangle/rectangle';
import { GhostingLine } from '../../../ghosting/line/line';

/** Colors of a total: its badge (text, background, border), light and dark */
export const TOTAL_COLORS = {
  blue: {
    fg: 'light-dark(#1d4ed8, #93c5fd)',
    bg: 'light-dark(#dbeafe, #172554)',
    border: 'light-dark(#bfdbfe, #1e3a8a)',
  },
  sky: {
    fg: 'light-dark(#0369a1, #7dd3fc)',
    bg: 'light-dark(#e0f2fe, #082f49)',
    border: 'light-dark(#bae6fd, #0c4a6e)',
  },
  green: {
    fg: 'light-dark(#047857, #6ee7b7)',
    bg: 'light-dark(#d1fae5, #022c22)',
    border: 'light-dark(#a7f3d0, #064e3b)',
  },
  amber: {
    fg: 'light-dark(#b45309, #fcd34d)',
    bg: 'light-dark(#fef3c7, #451a03)',
    border: 'light-dark(#fde68a, #78350f)',
  },
  red: {
    fg: 'light-dark(#b91c1c, #fca5a5)',
    bg: 'light-dark(#fee2e2, #450a0a)',
    border: 'light-dark(#fecaca, #7f1d1d)',
  },
  violet: {
    fg: 'light-dark(#6d28d9, #c4b5fd)',
    bg: 'light-dark(#ede9fe, #2e1065)',
    border: 'light-dark(#ddd6fe, #4c1d95)',
  },
  slate: {
    fg: 'light-dark(#334155, #cbd5e1)',
    bg: 'light-dark(#f1f5f9, #1e293b)',
    border: 'light-dark(#e2e8f0, #334155)',
  },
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
