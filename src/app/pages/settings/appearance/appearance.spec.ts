import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PALETTE_KEY, STYLE_KEY, THEME_KEY, ThemeService } from '../../../services/ui/theme.service';
import { Appearance } from './appearance';

describe('Appearance', () => {
  const root = document.documentElement;

  const render = async () => {
    const fixture = TestBed.createComponent(Appearance);
    await fixture.whenStable();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Appearance],
      providers: [provideRouter([])],
    });
  });

  afterEach(() => {
    localStorage.removeItem(THEME_KEY);
    localStorage.removeItem(PALETTE_KEY);
    localStorage.removeItem(STYLE_KEY);
    root.classList.remove('dark');
    root.style.colorScheme = '';
    delete root.dataset['palette'];
    delete root.dataset['style'];
  });

  it('shows its trail under the settings', async () => {
    const element = (await render()).nativeElement as HTMLElement;
    const link = element.querySelector('.trail a') as HTMLAnchorElement;
    expect(link.textContent).toContain('Settings');
    expect(link.getAttribute('href')).toBe('/settings');
    expect(element.querySelector('.trail')?.textContent).toContain('Appearance');
  });

  it('chooses the mode in a dropdown', async () => {
    const fixture = await render();
    const element = fixture.nativeElement as HTMLElement;
    (element.querySelector('mat-select.mode .mat-mdc-select-trigger') as HTMLElement).click();
    await fixture.whenStable();
    const options = Array.from(document.querySelectorAll('mat-option')) as HTMLElement[];
    expect(options.map((option) => option.textContent?.trim())).toEqual(['Light', 'Dark', 'System']);

    options[1].click();
    await fixture.whenStable();
    expect(TestBed.inject(ThemeService).mode()).toBe('dark');
    expect(root.classList.contains('dark')).toBe(true);
  });

  it('chooses the color theme, each one previewed in light and dark', async () => {
    const fixture = await render();
    const element = fixture.nativeElement as HTMLElement;
    const palettes = Array.from(element.querySelectorAll('[aria-labelledby="appearance-palette"] button.palette')) as HTMLButtonElement[];
    expect(palettes.map((palette) => palette.textContent)).toEqual([
      expect.stringContaining('Wolves'),
      expect.stringContaining('Azure'),
    ]);
    expect(palettes[0].getAttribute('aria-checked')).toBe('true');
    const previews = Array.from(palettes[1].querySelectorAll('.preview')) as HTMLElement[];
    expect(previews.map((preview) => [preview.dataset['palette'], preview.style.colorScheme])).toEqual([
      ['azur', 'light'],
      ['azur', 'dark'],
    ]);

    palettes[1].click();
    await fixture.whenStable();
    expect(palettes[1].getAttribute('aria-checked')).toBe('true');
    expect(palettes[0].getAttribute('aria-checked')).toBe('false');
    expect(root.dataset['palette']).toBe('azur');
    expect(localStorage.getItem(PALETTE_KEY)).toBe('azur');
  });

  it('chooses the style, each one previewed in light and dark', async () => {
    const fixture = await render();
    const element = fixture.nativeElement as HTMLElement;
    const styles = Array.from(
      element.querySelectorAll('[aria-labelledby="appearance-style"] button.palette'),
    ) as HTMLButtonElement[];
    expect(styles.map((style) => style.textContent)).toEqual([
      expect.stringContaining('Ice'),
      expect.stringContaining('Pack'),
    ]);
    expect(styles[0].getAttribute('aria-checked')).toBe('true');
    const previews = Array.from(styles[1].querySelectorAll('.preview')) as HTMLElement[];
    expect(previews.map((preview) => [preview.dataset['style'], preview.style.colorScheme])).toEqual([
      ['meute', 'light'],
      ['meute', 'dark'],
    ]);

    styles[1].click();
    await fixture.whenStable();
    expect(styles[1].getAttribute('aria-checked')).toBe('true');
    expect(root.dataset['style']).toBe('meute');
    expect(localStorage.getItem(STYLE_KEY)).toBe('meute');
  });
});
