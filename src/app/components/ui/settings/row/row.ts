import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';

/**
 * A row of the settings, in the style of Windows: an icon, a title, a
 * description, its control on the right (projected) or, given a link, a
 * chevron to open its page. Content marked "below" goes under the row, in the
 * same tile (the choices of colors).
 */
@Component({
  selector: 'app-ui-settings-row',
  imports: [MatIconModule, NgTemplateOutlet, RouterLink],
  template: `
    <ng-template #content>
      @if (icon()) {
        <mat-icon class="row-icon" aria-hidden="true">{{ icon() }}</mat-icon>
      }
      <span class="row-text">
        <span class="row-heading" [attr.id]="headingId()">{{ heading() }}</span>
        @if (description()) {
          <span class="row-description">{{ description() }}</span>
        }
      </span>
      <span class="row-control"><ng-content></ng-content></span>
      @if (link()) {
        <mat-icon class="row-chevron" aria-hidden="true">chevron_right</mat-icon>
      }
    </ng-template>

    <div class="tile">
      @if (link(); as link) {
        <a class="row" [routerLink]="link"><ng-container [ngTemplateOutlet]="content" /></a>
      } @else {
        <div class="row"><ng-container [ngTemplateOutlet]="content" /></div>
      }
      <ng-content select="[below]"></ng-content>
    </div>
  `,
  styleUrl: './row.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsRow {
  heading = input.required<string>();
  description = input('');
  /** Material icon */
  icon = input('');
  /** Page the row opens: the whole row is a link */
  link = input<string | null>(null);
  /** Id of the title, to label the control (aria-labelledby) */
  headingId = input<string | null>(null);
}
