import { TestBed } from '@angular/core/testing';

import { PALETTE_KEY, THEME_KEY, ThemeService } from './theme.service';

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
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.removeItem(THEME_KEY);
    localStorage.removeItem(PALETTE_KEY);
    delete root.dataset['palette'];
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

  it('uses the Azur colors by default', () => {
    expect(create().palette()).toBe('azur');
    expect(root.dataset['palette']).toBe('azur');
  });

  it('applies and remembers the color theme chosen', () => {
    const service = create();
    service.setPalette('loups');
    TestBed.tick();

    expect(root.dataset['palette']).toBe('loups');
    expect(localStorage.getItem(PALETTE_KEY)).toBe('loups');

    service.setPalette('azur');
    expect(localStorage.getItem(PALETTE_KEY)).toBeNull();
  });

  it('starts with the color theme remembered', () => {
    localStorage.setItem(PALETTE_KEY, 'loups');
    expect(create().palette()).toBe('loups');
  });

  it('ignores an unknown color theme remembered', () => {
    localStorage.setItem(PALETTE_KEY, 'pink');
    expect(create().palette()).toBe('azur');
  });
});
