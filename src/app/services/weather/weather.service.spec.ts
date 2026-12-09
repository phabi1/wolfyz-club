import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { provideTestDefaults } from '../../../testing/test-providers';
import { WeatherService } from './weather.service';

describe('WeatherService', () => {
  let service: WeatherService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTestDefaults()] });
    service = TestBed.inject(WeatherService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('finds the places matching a name', async () => {
    const place = {
      name: 'Lyon',
      region: 'Auvergne-Rhône-Alpes',
      country: 'France',
      latitude: 45.75,
      longitude: 4.85,
    };
    const result = firstValueFrom(service.geocode('Lyon'));
    http.expectOne('http://api.test/weather/geocoding?name=Lyon').flush({ items: [place] });
    expect(await result).toEqual([place]);
  });
});
