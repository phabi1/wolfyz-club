import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideTestDefaults } from '../../../../../../testing/test-providers';
import { Weather, WeatherData } from './weather';
import { weatherCode } from './weather-codes';

describe('Weather', () => {
  let fixture: ComponentFixture<Weather>;
  let http: HttpTestingController;

  const data: WeatherData = {
    current: { temperature: 9.4, weather_code: 61, wind_speed: 14.6 },
    daily: [
      { date: '2026-12-09', weather_code: 61, min: 3.5, max: 11.6 },
      { date: '2026-12-10', weather_code: 0, min: 2.1, max: 8.2 },
      { date: '2026-12-11', weather_code: 3, min: 4.7, max: 10.2 },
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Weather],
      providers: [provideTestDefaults()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Weather);
  });

  afterEach(() => http.verify());

  function render(settings: Record<string, unknown>): HTMLElement {
    for (const [name, value] of Object.entries(settings)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('asks for a place when none is set, without reading the source', () => {
    const element = render({ location: '' });
    expect(element.textContent).toContain('Lieu à configurer');
  });

  it('shows the weather of its place now and the next days', async () => {
    const element = render({ location: 'Paris', latitude: 48.85, longitude: 2.35 });
    http
      .expectOne('http://api.test/dashboards/sources/weather?latitude=48.85&longitude=2.35')
      .flush({ data });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(element.textContent).toContain('Météo · Paris');
    expect(element.querySelector('.temperature')!.textContent).toBe('9°');
    expect(element.textContent).toContain('Pluie · vent 15 km/h');
    const days = Array.from(element.querySelectorAll('.days li')).map((day) =>
      day.textContent!.replace(/\s+/g, ' ').trim(),
    );
    expect(days).toHaveLength(3);
    expect(days[0]).toBe("Aujourd'huiwater_drop 4° / 12°");
  });

  it('says when the weather is unavailable', async () => {
    const element = render({ latitude: '48.85', longitude: '2.35' });
    http
      .expectOne(() => true)
      .flush({ error: 'source_unavailable' }, { status: 503, statusText: 'Service Unavailable' });
    fixture.detectChanges();
    expect(element.textContent).toContain('Météo indisponible');
  });

  it('maps the WMO codes', () => {
    expect(weatherCode(0)).toEqual({ icon: 'wb_sunny', label: 'Ensoleillé' });
    expect(weatherCode(81).label).toBe('Averses');
    expect(weatherCode(96).icon).toBe('thunderstorm');
  });
});
