import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { initialsOf } from '../../../components/auth/profile/profile';
import { SettingsPage, type SettingsCrumb } from '../../../components/ui/settings/page/page';
import { SettingsRow } from '../../../components/ui/settings/row/row';
import { AuthService } from '../../../services/auth.service';
import { ThemeService } from '../../../services/ui/theme.service';
import { SETTINGS_LABEL } from '../settings-labels';

/**
 * Home of the settings, in the style of Windows: the signed-in user, then the
 * pages of the settings with a summary of their current choices.
 */
@Component({
  selector: 'app-settings-home',
  imports: [SettingsPage, SettingsRow],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsHome {
  private readonly authService = inject(AuthService);
  private readonly themeService = inject(ThemeService);

  readonly trail: SettingsCrumb[] = [{ label: SETTINGS_LABEL }];

  readonly name = this.authService.displayName;
  readonly initials = computed(() => initialsOf(this.name()));

  /** "Light · Wolves": the choices of the Appearance page */
  readonly appearance = computed(() => {
    const modes = {
      light: $localize`:@@theme.light:Light`,
      dark: $localize`:@@theme.dark:Dark`,
      system: $localize`:@@theme.system:System`,
    };
    const palettes = {
      azur: $localize`:@@appearance.palette.azur:Azure`,
      loups: $localize`:@@appearance.palette.loups:Wolves`,
    };
    return `${modes[this.themeService.mode()]} · ${palettes[this.themeService.palette()]}`;
  });
}
