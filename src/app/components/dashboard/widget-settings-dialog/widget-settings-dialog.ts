import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { FormlyFieldConfig, FormlyForm } from '@ngx-formly/core';

export interface WidgetSettingsDialogData {
  /** Label of the widget (its preset) */
  title: string;
  fields: FormlyFieldConfig[];
  settings: Record<string, any>;
}

/**
 * The settings of a widget in a form; closes with the edited settings (the
 * fields of the form only) or undefined when cancelled.
 */
@Component({
  selector: 'app-dashboard-widget-settings-dialog',
  imports: [FormlyForm, MatButtonModule, MatDialogModule, ReactiveFormsModule],
  templateUrl: './widget-settings-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WidgetSettingsDialog {
  private readonly dialogRef = inject(MatDialogRef<WidgetSettingsDialog, Record<string, any>>);
  readonly data = inject<WidgetSettingsDialogData>(MAT_DIALOG_DATA);

  readonly form = new FormGroup({});
  readonly model: Record<string, any> = structuredClone(this.data.settings);

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    // A field emptied clears its setting (undefined would be dropped)
    const settings = Object.entries(this.form.getRawValue() as Record<string, unknown>).map(
      ([key, value]) => [key, value === undefined || value === '' ? null : value],
    );
    this.dialogRef.close(Object.fromEntries(settings));
  }
}
