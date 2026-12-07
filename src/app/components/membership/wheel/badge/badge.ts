import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatTooltip } from '@angular/material/tooltip';

/** Lightening holes of the hub, around the bearing */
const HOLES = Array.from({ length: 5 }, (_, index) => {
  const angle = ((-90 + index * 72) * Math.PI) / 180;
  return { x: 16 + 6 * Math.cos(angle), y: 16 + 6 * Math.sin(angle) };
});

/**
 * A wheel shown as a roller skate wheel seen from the side: the tire in the
 * wheel's color, a hub with holes and the bearing; its title in a tooltip
 */
@Component({
  selector: 'app-membership-wheel-badge',
  imports: [MatTooltip],
  templateUrl: './badge.html',
  styleUrl: './badge.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WheelBadge {
  color = input<string | null | undefined>(null);
  label = input<string>('');
  size = input<'normal' | 'small'>('normal');

  readonly tireColor = computed(() => this.color() || '#cbd5e1');
  readonly holes = HOLES;
}
