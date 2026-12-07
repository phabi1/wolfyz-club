import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatTooltip } from '@angular/material/tooltip';

/** A wheel shown as a circle of its color, its title in a tooltip */
@Component({
  selector: 'app-membership-wheel-badge',
  imports: [MatTooltip],
  template: `<span
    class="wheel"
    [class.small]="size() === 'small'"
    role="img"
    [style.background-color]="color()"
    [attr.aria-label]="label()"
    [matTooltip]="label()"
  ></span>`,
  styleUrl: './badge.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WheelBadge {
  color = input<string | null | undefined>(null);
  label = input<string>('');
  size = input<'normal' | 'small'>('normal');
}
