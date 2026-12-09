import {
  Component,
  computed,
  effect,
  inject,
  input,
  reflectComponentType,
  signal,
  Type,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { DASHBOARD_WIDGETS } from '../widget-registry';

/**
 * The component of a widget type, with the settings of the widget as inputs:
 * only those the component declares (stored settings may hold keys a widget
 * no longer has, which Angular would refuse).
 */
@Component({
  selector: 'app-ui-dashboard-widget-outlet',
  imports: [NgComponentOutlet],
  templateUrl: './widget-outlet.html',
  styleUrls: ['./widget-outlet.css'],
})
export class WidgetOutlet {
  private widgetRegistry = inject(DASHBOARD_WIDGETS);

  type = input.required<string>();
  settings = input.required<Record<string, any>>();

  cmp = signal<Type<unknown> | null>(null);

  readonly inputs = computed(() => {
    const cmp = this.cmp();
    const declared = new Set(
      (cmp ? (reflectComponentType(cmp)?.inputs ?? []) : []).map((input) => input.templateName),
    );
    return Object.fromEntries(
      Object.entries(this.settings()).filter(([name]) => declared.has(name)),
    );
  });

  constructor() {
    effect(async () => {
      const fn = this.widgetRegistry[this.type()];
      this.cmp.set(fn ? await fn() : null);
    });
  }
}
