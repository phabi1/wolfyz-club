import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { firstValueFrom, Observable } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { DashboardLayout, DashboardService } from '../../../services/dashboard/dashboard.service';
import { ConfirmDialogService } from '../../../services/ui/confirm-dialog.service';
import { Dashboard } from '../../ui/dashboard/dashboard';
import type { Widget, WidgetPreset } from '../../ui/dashboard/widget';
import { DASHBOARD_WIDGET_SETTINGS } from '../../ui/dashboard/widget-registry';
import { AddWidgetDialog, AddWidgetDialogData } from '../add-widget-dialog/add-widget-dialog';
import {
  WidgetSettingsDialog,
  WidgetSettingsDialogData,
} from '../widget-settings-dialog/widget-settings-dialog';
import { configurableFields } from '../widgets/widget-settings';

/** view: the dashboard of the user; mine: customizing it; default: editing the default layout */
type Mode = 'view' | 'mine' | 'default';

/**
 * Dashboard served by the API: the layout of the user (or the default one),
 * which they can customize (move, resize, add, remove widgets) or reset.
 * The users with the dashboard.edit permission also edit the default layout.
 * The widgets are added from presets (a type with its settings, served by the
 * API). The page provides the widget components by type
 * (provideDashboardWidgets) and the labels of the presets (add dialog); the
 * widgets read their title and subtitle from the settings of their preset.
 */
@Component({
  selector: 'app-editable-dashboard',
  imports: [Dashboard, MatButtonModule, MatIconModule, MatMenuModule, MatSnackBarModule, MatTooltipModule],
  templateUrl: './editable-dashboard.html',
  styleUrls: ['./editable-dashboard.css'],
})
export class EditableDashboard {
  private readonly dashboardService = inject(DashboardService);
  private readonly authService = inject(AuthService);
  private readonly confirmDialogService = inject(ConfirmDialogService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly settingsForms = inject(DASHBOARD_WIDGET_SETTINGS);

  /**
   * A widget is configurable when its preset lets the user change some
   * settings and the form of its type has fields for them
   */
  readonly configurable = (widget: Widget): boolean => this.settingsFields(widget).length > 0;

  /** Name of the dashboard in the API */
  readonly name = input.required<string>();
  /** Labels of the presets, by preset (add dialog) */
  readonly labels = input<Record<string, string>>({});

  readonly layout = signal<DashboardLayout | null>(null);
  readonly mode = signal<Mode>('view');
  readonly draft = signal<Widget[]>([]);
  readonly catalog = signal<WidgetPreset[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly editing = computed(() => this.mode() !== 'view');
  readonly widgets = computed(() => (this.editing() ? this.draft() : (this.layout()?.widgets ?? [])));
  readonly canEditDefault = computed(() => this.authService.hasPermission('dashboard.edit'));
  /** The floating button opens a menu when there is more than customizing */
  readonly hasMenu = computed(() => !!this.layout()?.customized || this.canEditDefault());

  constructor() {
    effect(() => {
      const name = this.name();
      void this.run(this.dashboardService.get(name), (layout) => this.layout.set(layout), true);
    });
  }

  label(preset: string): string {
    return this.labels()[preset] ?? preset;
  }

  customize(): void {
    const layout = this.layout();
    if (!layout) {
      return;
    }
    this.startEditing('mine', layout);
  }

  async editDefault(): Promise<void> {
    await this.run(this.dashboardService.getDefault(this.name()), (layout) =>
      this.startEditing('default', layout),
    );
  }

  /** Chooses a preset in a dialog and adds its widget */
  async openAddDialog(): Promise<void> {
    const preset = await firstValueFrom(
      this.dialog
        .open<AddWidgetDialog, AddWidgetDialogData, WidgetPreset>(AddWidgetDialog, {
          data: { presets: this.catalog().map((preset) => ({ preset, label: this.label(preset.preset) })) },
          width: '720px',
          maxWidth: '95vw',
        })
        .afterClosed(),
    );
    if (preset) {
      this.add(preset);
    }
  }

  add(preset: WidgetPreset): void {
    const bottom = Math.max(0, ...this.draft().map((widget) => (widget.y ?? 0) + (widget.rows ?? 1)));
    this.draft.update((widgets) => [
      ...widgets,
      {
        id: crypto.randomUUID(),
        preset: preset.preset,
        type: preset.type,
        x: 0,
        y: bottom,
        cols: preset.cols,
        rows: preset.rows,
        settings: structuredClone(preset.settings ?? {}),
        configurable: preset.configurable ?? [],
      },
    ]);
  }

  /** Edits the settings of a widget in a dialog (saved with the dashboard) */
  async configure(widget: Widget): Promise<void> {
    const fields = this.settingsFields(widget);
    if (!fields.length) {
      return;
    }
    const settings = await firstValueFrom(
      this.dialog
        .open<WidgetSettingsDialog, WidgetSettingsDialogData, Record<string, any>>(WidgetSettingsDialog, {
          data: { title: this.label(widget.preset), fields, settings: widget.settings ?? {} },
          width: '560px',
          maxWidth: '95vw',
        })
        .afterClosed(),
    );
    if (!settings) {
      return;
    }
    // Gridster keeps the widget object: changed in place, then a new list
    widget.settings = { ...widget.settings, ...settings };
    this.draft.update((widgets) => [...widgets]);
  }

  /** The fields of the settings form of a widget its preset lets the user change */
  private settingsFields(widget: Widget) {
    const configurable = widget.configurable ?? [];
    if (!configurable.length || !Object.hasOwn(this.settingsForms, widget.type)) {
      return [];
    }
    return configurableFields(this.settingsForms[widget.type](), configurable);
  }

  remove(widget: Widget): void {
    this.draft.update((widgets) => widgets.filter((item) => item !== widget));
  }

  cancel(): void {
    this.mode.set('view');
    this.draft.set([]);
    this.error.set(null);
  }

  async save(): Promise<void> {
    const name = this.name();
    const widgets = this.draft();
    if (this.mode() === 'default') {
      // The default layout as the user sees it (limited to their permissions)
      await this.run(this.dashboardService.saveDefault(name, widgets), () => undefined);
      if (this.error()) {
        return;
      }
      await this.run(this.dashboardService.get(name), (layout) => this.saved(layout));
    } else {
      await this.run(this.dashboardService.saveMine(name, widgets), (layout) => this.saved(layout));
    }
  }

  async reset(): Promise<void> {
    const confirmed = await firstValueFrom(
      this.confirmDialogService.confirm({
        title: $localize`:@@dashboard.reset.title:Reset the dashboard`,
        message: $localize`:@@dashboard.reset.message:Your customization will be lost and the default dashboard shown again.`,
        confirmLabel: $localize`:@@dashboard.reset.confirm:Reset`,
        cancelLabel: $localize`:@@common.button.cancel:Cancel`,
        confirmColor: 'warn',
      }),
    );
    if (!confirmed) {
      return;
    }
    await this.run(this.dashboardService.resetMine(this.name()), (layout) => this.layout.set(layout));
  }

  private startEditing(mode: Mode, layout: DashboardLayout): void {
    // A copy: gridster moves the widgets in place, cancel keeps the layout
    this.draft.set(structuredClone(layout.widgets));
    this.catalog.set(layout.catalog);
    this.error.set(null);
    this.mode.set(mode);
  }

  private saved(layout: DashboardLayout): void {
    this.layout.set(layout);
    this.mode.set('view');
    this.draft.set([]);
    this.snackBar.open($localize`:@@dashboard.saved:Dashboard saved`, undefined, { duration: 3000 });
  }

  private async run<T>(request: Observable<T>, next: (value: T) => void, loading = false): Promise<void> {
    this.error.set(null);
    this.loading.set(loading);
    this.saving.set(!loading);
    try {
      next(await firstValueFrom(request));
    } catch (error) {
      this.error.set(
        error instanceof HttpErrorResponse && typeof error.error?.message === 'string' && error.status === 400
          ? error.error.message
          : $localize`:@@dashboard.error:The dashboard could not be loaded or saved.`,
      );
    } finally {
      this.loading.set(false);
      this.saving.set(false);
    }
  }
}
