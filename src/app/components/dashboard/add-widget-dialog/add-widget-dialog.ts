import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import type { WidgetPreset } from '../../ui/dashboard/widget';

export interface AddWidgetDialogData {
  /** The presets the user can add, with their label */
  presets: { preset: WidgetPreset; label: string }[];
}

/**
 * The presets a user can add to their dashboard, searchable by label; closes
 * with the chosen preset (undefined when cancelled).
 */
@Component({
  selector: 'app-dashboard-add-widget-dialog',
  imports: [MatButtonModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule],
  templateUrl: './add-widget-dialog.html',
  styleUrl: './add-widget-dialog.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddWidgetDialog {
  private readonly dialogRef = inject(MatDialogRef<AddWidgetDialog, WidgetPreset>);
  private readonly data = inject<AddWidgetDialogData>(MAT_DIALOG_DATA);

  readonly search = signal('');
  readonly presets = computed(() => {
    const search = normalize(this.search());
    return this.data.presets.filter(({ label }) => normalize(label).includes(search));
  });

  icon(preset: WidgetPreset): string {
    return typeof preset.settings?.['icon'] === 'string' ? preset.settings['icon'] : 'widgets';
  }

  choose(preset: WidgetPreset): void {
    this.dialogRef.close(preset);
  }
}

/** Case and accents ignored */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
