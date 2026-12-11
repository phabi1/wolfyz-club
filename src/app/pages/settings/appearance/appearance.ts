import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { SettingsPage, type SettingsCrumb } from '../../../components/ui/settings/page/page';
import { SettingsRow } from '../../../components/ui/settings/row/row';
import { ThemeMode, ThemePalette, ThemeService } from '../../../services/ui/theme.service';
import { SETTINGS_LABEL } from '../settings-labels';

/**
 * The appearance of the application for the user: light, dark or that of
 * the device, and its color theme, each one shown in light and in dark.
 * Applied at once, remembered in the browser (see ThemeService).
 */
@Component({
  selector: 'app-settings-appearance',
  imports: [MatIconModule, MatSelectModule, SettingsPage, SettingsRow],
  templateUrl: './appearance.html',
  styleUrl: './appearance.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Appearance {
  protected readonly themeService = inject(ThemeService);

  readonly mode = this.themeService.mode;
  readonly palette = this.themeService.palette;

  readonly trail: SettingsCrumb[] = [
    { label: SETTINGS_LABEL, to: '/settings' },
    { label: $localize`:@@appearance.title:Appearance` },
  ];

  readonly modes: { mode: ThemeMode; label: string }[] = [
    { mode: 'light', label: $localize`:@@theme.light:Light` },
    { mode: 'dark', label: $localize`:@@theme.dark:Dark` },
    { mode: 'system', label: $localize`:@@theme.system:System` },
  ];

  readonly palettes: { palette: ThemePalette; label: string; description: string }[] = [
    {
      palette: 'azur',
      label: $localize`:@@appearance.palette.azur:Azure`,
      description: $localize`:@@appearance.palette.azur.description:Blue, with a navy sidebar`,
    },
    {
      palette: 'loups',
      label: $localize`:@@appearance.palette.loups:Wolves`,
      description: $localize`:@@appearance.palette.loups.description:The red and gray of the club logo`,
    },
  ];
}
