import { Component } from '@angular/core';

@Component({
  selector: '[app-ui-dashboard-widget-list-item]',
  template: `
    <div class="rounded-xl border border-slate-200 dark:border-(--mat-sys-outline-variant) bg-slate-50 dark:bg-(--mat-sys-surface-container-high) p-3">
      <ng-content></ng-content>
    </div>
  `,
})
export class ListItem {}