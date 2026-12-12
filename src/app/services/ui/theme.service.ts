import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable, signal } from '@angular/core';

/** The theme chosen: light, dark or that of the device */
export type ThemeMode = 'light' | 'dark' | 'system';

/** Where the choice is kept (read before Angular starts, see index.html) */
export const THEME_KEY = 'theme';

const MODES: readonly ThemeMode[] = ['light', 'dark', 'system'];

/** The color themes, each one light or dark (see material-theme.scss) */
export type ThemePalette = 'azur' | 'loups';

/** Where the color theme is kept (read before Angular starts too) */
export const PALETTE_KEY = 'palette';

export const PALETTES: readonly ThemePalette[] = ['loups', 'azur'];

const DEFAULT_PALETTE: ThemePalette = 'loups';

/**
 * The styles of the application, in every color theme (see
 * material-theme.scss): Glace, light and airy; Meute, sporty (charcoal menu,
 * condensed titles, sharp corners)
 */
export type ThemeStyle = 'glace' | 'meute';

/** Where the style is kept (read before Angular starts too) */
export const STYLE_KEY = 'style';

export const STYLES: readonly ThemeStyle[] = ['glace', 'meute'];

const DEFAULT_STYLE: ThemeStyle = 'glace';

/**
 * Light or dark theme of the application, chosen by the user (remembered in
 * the browser), the device setting by default. Sets the class "dark" (the
 * dark: variants of Tailwind) and the color-scheme (the Material theme) of
 * the document. Also its color theme (data-palette), Loups (the colors of
 * the logo) by default, and its style (data-style), Glace by default.
 */
@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly media = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);

  readonly mode = signal<ThemeMode>(this.stored());
  readonly palette = signal<ThemePalette>(this.storedPalette());
  readonly style = signal<ThemeStyle>(this.storedStyle());
  readonly dark = computed(() =>
    this.mode() === 'system' ? this.systemDark() : this.mode() === 'dark',
  );

  constructor() {
    this.media?.addEventListener?.('change', (event) => this.systemDark.set(event.matches));
    effect(() => {
      const root = this.document.documentElement;
      root.classList.toggle('dark', this.dark());
      root.style.colorScheme = this.dark() ? 'dark' : 'light';
    });
    effect(() => {
      this.document.documentElement.dataset['palette'] = this.palette();
    });
    effect(() => {
      this.document.documentElement.dataset['style'] = this.style();
    });
  }

  set(mode: ThemeMode): void {
    this.mode.set(mode);
    try {
      if (mode === 'system') {
        localStorage.removeItem(THEME_KEY);
      } else {
        localStorage.setItem(THEME_KEY, mode);
      }
    } catch {
      // Storage refused (private browsing): the choice lasts for the visit
    }
  }

  setPalette(palette: ThemePalette): void {
    this.palette.set(palette);
    try {
      if (palette === DEFAULT_PALETTE) {
        localStorage.removeItem(PALETTE_KEY);
      } else {
        localStorage.setItem(PALETTE_KEY, palette);
      }
    } catch {
      // Storage refused (private browsing): the choice lasts for the visit
    }
  }

  setStyle(style: ThemeStyle): void {
    this.style.set(style);
    try {
      if (style === DEFAULT_STYLE) {
        localStorage.removeItem(STYLE_KEY);
      } else {
        localStorage.setItem(STYLE_KEY, style);
      }
    } catch {
      // Storage refused (private browsing): the choice lasts for the visit
    }
  }

  private storedStyle(): ThemeStyle {
    try {
      const style = localStorage.getItem(STYLE_KEY) as ThemeStyle | null;
      return style && STYLES.includes(style) ? style : DEFAULT_STYLE;
    } catch {
      return DEFAULT_STYLE;
    }
  }

  private storedPalette(): ThemePalette {
    try {
      const palette = localStorage.getItem(PALETTE_KEY) as ThemePalette | null;
      return palette && PALETTES.includes(palette) ? palette : DEFAULT_PALETTE;
    } catch {
      return DEFAULT_PALETTE;
    }
  }

  private stored(): ThemeMode {
    try {
      const mode = localStorage.getItem(THEME_KEY) as ThemeMode | null;
      return mode && MODES.includes(mode) ? mode : 'system';
    } catch {
      return 'system';
    }
  }
}
