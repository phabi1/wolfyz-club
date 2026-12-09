import { Component, computed, inject, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { DASHBOARD_SOURCE_PARAMS } from '../../../ui/dashboard/widget-registry';
import { resolveWidgetUrl } from '../widget-url';

/**
 * A link to a page: a label and an icon (Material Icons name), settings of
 * its preset. The url is resolved by resolveWidgetUrl (path of the club or
 * http(s) address, parameters of the page replaced); any other url shows no
 * link.
 */
@Component({
  selector: 'app-dashboard-widget-call-to-action',
  imports: [MatIconModule, NgTemplateOutlet, RouterLink],
  templateUrl: './call-to-action.html',
  styleUrl: './call-to-action.css',
})
export class CallToAction {
  private readonly params = inject(DASHBOARD_SOURCE_PARAMS);
  private readonly router = inject(Router);

  readonly label = input.required<string>();
  readonly icon = input<string>('arrow_forward');
  readonly url = input.required<string | null>();

  readonly link = computed(() => resolveWidgetUrl(this.url(), this.params, this.router));
}
