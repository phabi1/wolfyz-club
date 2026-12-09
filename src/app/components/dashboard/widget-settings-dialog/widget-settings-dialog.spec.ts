import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { provideTestDefaults } from '../../../../testing/test-providers';
import { configurableFields, DEFAULT_WIDGET_SETTINGS } from '../widgets/widget-settings';
import { WidgetSettingsDialog } from './widget-settings-dialog';

describe('WidgetSettingsDialog', () => {
  let fixture: ComponentFixture<WidgetSettingsDialog>;
  let close: ReturnType<typeof vi.fn>;

  async function create(type: string, settings: Record<string, any>, configurable?: string[]) {
    const fields = DEFAULT_WIDGET_SETTINGS[type]();
    close = vi.fn();
    await TestBed.configureTestingModule({
      imports: [WidgetSettingsDialog],
      providers: [
        provideTestDefaults(),
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            title: 'Cours',
            fields: configurable ? configurableFields(fields, configurable) : fields,
            settings,
          },
        },
        { provide: MatDialogRef, useValue: { close } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(WidgetSettingsDialog);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const input = (name: string) =>
    fixture.nativeElement.querySelector(`input[id*="_${name}_"]`) as HTMLInputElement;

  function type(name: string, value: string) {
    input(name).value = value;
    input(name).dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  it('edits the settings of a total, the others kept out of the form', async () => {
    await create('total', {
      source: 'total-lessons',
      title: 'Cours',
      icon: 'school',
      color: 'violet',
    });
    expect(input('title').value).toBe('Cours');

    type('title', 'Les cours');
    fixture.componentInstance.save();

    expect(close).toHaveBeenCalledWith({
      title: 'Les cours',
      icon: 'school',
      color: 'violet',
      url: null,
    });
  });

  it('keeps the dialog open while the form is invalid', async () => {
    await create('call-to-action', { label: 'Site', url: 'https://example.org' });

    type('url', 'javascript:alert(1)');
    fixture.componentInstance.save();
    type('url', '');
    fixture.componentInstance.save();

    expect(close).not.toHaveBeenCalled();
  });

  it('edits the place of the weather', async () => {
    await create('weather', { source: 'weather', location: '', latitude: null, longitude: null });

    type('location', 'Paris');
    type('latitude', '48.8566');
    type('longitude', '2.3522');
    fixture.componentInstance.save();

    expect(close).toHaveBeenCalledWith({ location: 'Paris', latitude: 48.8566, longitude: 2.3522 });
  });

  it('shows the configurable settings only', async () => {
    await create('total', { source: 'total-lessons', title: 'Cours', color: 'violet' }, ['title']);
    expect(input('color')).toBeNull();

    type('title', 'Les cours');
    fixture.componentInstance.save();

    expect(close).toHaveBeenCalledWith({ title: 'Les cours' });
  });

  it('keeps the city search when the place settings are configurable', () => {
    const fields = (configurable: string[]) =>
      configurableFields(DEFAULT_WIDGET_SETTINGS['weather'](), configurable);

    expect(fields(['location', 'latitude', 'longitude'])).toHaveLength(3);
    // Without the coordinates: no search (it fills them), no group
    expect(fields(['location']).map((field) => field.key)).toEqual(['location']);
    expect(fields([])).toEqual([]);
  });

  describe('city search of the weather', () => {
    const lyon = {
      name: 'Lyon',
      region: 'Auvergne-Rhône-Alpes',
      country: 'France',
      latitude: 45.75,
      longitude: 4.85,
    };

    const search = () =>
      fixture.nativeElement.querySelector('input.city-search') as HTMLInputElement;
    const options = () => Array.from(document.querySelectorAll('mat-option')) as HTMLElement[];

    async function find(name: string, places: unknown[] | null) {
      search().dispatchEvent(new Event('focusin'));
      search().value = name;
      search().dispatchEvent(new Event('input'));
      const http = TestBed.inject(HttpTestingController);
      const request = await vi.waitFor(() =>
        http.expectOne(`http://api.test/weather/geocoding?name=${name}`),
      );
      if (places === null) {
        request.flush(null, { status: 503, statusText: 'Unavailable' });
      } else {
        request.flush({ items: places });
      }
      fixture.detectChanges();
      await fixture.whenStable();
    }

    beforeEach(async () => {
      await create('weather', { source: 'weather', location: '', latitude: null, longitude: null });
    });

    it('fills in the place and its coordinates with the city chosen', async () => {
      await find('Lyon', [lyon]);
      expect(options()[0].textContent).toContain('Auvergne-Rhône-Alpes, France');

      options()[0].click();
      fixture.detectChanges();
      expect(search().value).toBe('');
      fixture.componentInstance.save();

      expect(close).toHaveBeenCalledWith({ location: 'Lyon', latitude: 45.75, longitude: 4.85 });
    });

    it('tells when no place matches', async () => {
      await find('Xyzzy', []);
      expect(options()[0].textContent).toContain('No place found');
    });

    it('tells when the search is unavailable', async () => {
      await find('Lyon', null);
      expect(options()[0].textContent).toContain('Search unavailable');
    });
  });
});
