import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable, signal } from '@angular/core';

/** The theme chosen: light, dark or that of the device */
export type ThemeMode = 'light' | 'dark' | 'system';

/** Where the choice is kept (read before Angular starts, see index.html) */
export const THEME_KEY = 'theme';

const MODES: readonly ThemeMode[] = ['light', 'dark', 'system'];

/**
 * Light or dark theme of the application, chosen by the user (remembered in
 * the browser), the device setting by default. Sets the class "dark" (the
 * dark: variants of Tailwind) and the color-scheme (the Material theme) of
 * the document.
 */
@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly media = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);

  readonly mode = signal<ThemeMode>(this.stored());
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

  private stored(): ThemeMode {
    try {
      const mode = localStorage.getItem(THEME_KEY) as ThemeMode | null;
      return mode && MODES.includes(mode) ? mode : 'system';
    } catch {
      return 'system';
    }
  }
}
