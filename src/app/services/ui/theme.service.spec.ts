import { TestBed } from '@angular/core/testing';

import { PALETTE_KEY, STYLE_KEY, THEME_KEY, ThemeService } from './theme.service';

describe('ThemeService', () => {
  const root = document.documentElement;

  function create(): ThemeService {
    const service = TestBed.inject(ThemeService);
    TestBed.tick();
    return service;
  }

  beforeEach(() => {
    localStorage.removeItem(THEME_KEY);
    localStorage.removeItem(PALETTE_KEY);
    localStorage.removeItem(STYLE_KEY);
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.removeItem(THEME_KEY);
    localStorage.removeItem(PALETTE_KEY);
    localStorage.removeItem(STYLE_KEY);
    delete root.dataset['palette'];
    delete root.dataset['style'];
    root.classList.remove('dark');
    root.style.colorScheme = '';
  });

  it('follows the device by default', () => {
    const service = create();
    expect(service.mode()).toBe('system');
    // No media query in the tests: a light device
    expect(root.classList.contains('dark')).toBe(false);
  });

  it('applies and remembers the dark theme chosen', () => {
    const service = create();
    service.set('dark');
    TestBed.tick();

    expect(root.classList.contains('dark')).toBe(true);
    expect(root.style.colorScheme).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
  });

  it('starts with the theme remembered', () => {
    localStorage.setItem(THEME_KEY, 'light');
    const service = create();
    expect(service.mode()).toBe('light');
    expect(root.classList.contains('dark')).toBe(false);
    expect(root.style.colorScheme).toBe('light');
  });

  it('forgets the choice back to the device setting', () => {
    const service = create();
    service.set('dark');
    service.set('system');
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
  });

  it('ignores an unknown theme remembered', () => {
    localStorage.setItem(THEME_KEY, 'pink');
    expect(create().mode()).toBe('system');
  });

  it('uses the colors of the logo by default', () => {
    expect(create().palette()).toBe('loups');
    expect(root.dataset['palette']).toBe('loups');
  });

  it('applies and remembers the color theme chosen', () => {
    const service = create();
    service.setPalette('azur');
    TestBed.tick();

    expect(root.dataset['palette']).toBe('azur');
    expect(localStorage.getItem(PALETTE_KEY)).toBe('azur');

    service.setPalette('loups');
    expect(localStorage.getItem(PALETTE_KEY)).toBeNull();
  });

  it('starts with the color theme remembered', () => {
    localStorage.setItem(PALETTE_KEY, 'azur');
    expect(create().palette()).toBe('azur');
  });

  it('ignores an unknown color theme remembered', () => {
    localStorage.setItem(PALETTE_KEY, 'pink');
    expect(create().palette()).toBe('loups');
  });

  it('uses the Glace style by default', () => {
    expect(create().style()).toBe('glace');
    expect(root.dataset['style']).toBe('glace');
  });

  it('applies and remembers the style chosen', () => {
    const service = create();
    service.setStyle('meute');
    TestBed.tick();

    expect(root.dataset['style']).toBe('meute');
    expect(localStorage.getItem(STYLE_KEY)).toBe('meute');

    service.setStyle('glace');
    expect(localStorage.getItem(STYLE_KEY)).toBeNull();
  });

  it('starts with the style remembered, ignores an unknown one', () => {
    localStorage.setItem(STYLE_KEY, 'meute');
    expect(create().style()).toBe('meute');
    TestBed.resetTestingModule();
    localStorage.setItem(STYLE_KEY, 'disco');
    expect(create().style()).toBe('glace');
  });
});
