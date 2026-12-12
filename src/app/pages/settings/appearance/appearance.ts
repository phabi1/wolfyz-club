import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { SettingsPage, type SettingsCrumb } from '../../../components/ui/settings/page/page';
import { SettingsRow } from '../../../components/ui/settings/row/row';
import {
  ThemeMode,
  ThemePalette,
  ThemeService,
  ThemeStyle,
} from '../../../services/ui/theme.service';
import { SETTINGS_LABEL } from '../settings-labels';

/**
 * The appearance of the application for the user: light, dark or that of
 * the device, its style and its color theme, each one shown in light and
 * in dark.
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
  readonly style = this.themeService.style;

  readonly trail: SettingsCrumb[] = [
    { label: SETTINGS_LABEL, to: '/settings' },
    { label: $localize`:@@appearance.title:Appearance` },
  ];

  readonly modes: { mode: ThemeMode; label: string }[] = [
    { mode: 'light', label: $localize`:@@theme.light:Light` },
    { mode: 'dark', label: $localize`:@@theme.dark:Dark` },
    { mode: 'system', label: $localize`:@@theme.system:System` },
  ];

  readonly styles: { style: ThemeStyle; label: string; description: string }[] = [
    {
      style: 'glace',
      label: $localize`:@@appearance.style.glace:Ice`,
      description: $localize`:@@appearance.style.glace.description:Light and airy: white cards, round corners`,
    },
    {
      style: 'meute',
      label: $localize`:@@appearance.style.meute:Pack`,
      description: $localize`:@@appearance.style.meute.description:Sporty: charcoal menu, titles in capitals`,
    },
  ];

  readonly palettes: { palette: ThemePalette; label: string; description: string }[] = [
    {
      palette: 'loups',
      label: $localize`:@@appearance.palette.loups:Wolves`,
      description: $localize`:@@appearance.palette.loups.description:The red and gray of the club logo`,
    },
    {
      palette: 'azur',
      label: $localize`:@@appearance.palette.azur:Azure`,
      description: $localize`:@@appearance.palette.azur.description:Ice blue`,
    },
  ];
}
