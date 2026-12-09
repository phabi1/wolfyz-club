import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Gridster, GridsterConfig, GridsterItem } from 'angular-gridster2';
import { Widget } from './widget';
import { WidgetOutlet } from './widget-outlet/widget-outlet';

const BASE_OPTIONS: GridsterConfig = {
  gridType: 'verticalFixed',
  maxCols: 12,
  maxItemCols: 12,
  fixedRowHeight: 100,
  margin: 14,
  outerMargin: true,
  outerMarginTop: 8,
  outerMarginRight: 8,
  outerMarginBottom: 8,
  outerMarginLeft: 8,
  mobileBreakpoint: 920,
  // Stacked on mobile, the widgets keep their desktop height
  keepFixedHeightInMobile: true,
  useTransformPositioning: true,
  pushItems: true,
};

/**
 * Grid of widgets. When editable, the user moves and resizes them (the widget
 * objects are updated in place) and can remove them.
 */
@Component({
  selector: 'app-ui-dashboard',
  imports: [Gridster, GridsterItem, WidgetOutlet, MatButtonModule, MatIconModule],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css'],
})
export class Dashboard {
  widgets = input.required<Widget[]>();
  editable = input(false);
  /** Whether a widget has settings to edit (a settings button when editable) */
  configurable = input<(widget: Widget) => boolean>(() => false);

  /** A widget was moved or resized */
  readonly changed = output<void>();
  readonly remove = output<Widget>();
  readonly configure = output<Widget>();

  readonly options = computed<GridsterConfig>(() => {
    const editable = this.editable();
    return {
      ...BASE_OPTIONS,
      draggable: { enabled: editable },
      resizable: { enabled: editable },
      itemChangeCallback: () => {
        if (editable) {
          this.changed.emit();
        }
      },
    };
  });
}
