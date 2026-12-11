import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** A step of the trail of a settings page: a link, except the last one */
export type SettingsCrumb = { label: string; to?: string };

/**
 * A page of the settings, in the style of the Windows settings: its trail as
 * a large title (Settings › Appearance), then its groups of rows.
 */
@Component({
  selector: 'app-ui-settings-page',
  imports: [RouterLink],
  template: `
    <section class="settings-page">
      <h1 class="trail">
        @for (crumb of trail(); track $index; let last = $last) {
          @if (crumb.to && !last) {
            <a class="crumb" [routerLink]="crumb.to">{{ crumb.label }}</a>
            <span class="separator" aria-hidden="true">›</span>
          } @else {
            <span class="crumb current">{{ crumb.label }}</span>
          }
        }
      </h1>
      <ng-content></ng-content>
    </section>
  `,
  styleUrl: './page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage {
  trail = input.required<SettingsCrumb[]>();
}
