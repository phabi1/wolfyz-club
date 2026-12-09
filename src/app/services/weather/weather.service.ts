import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, type Observable } from 'rxjs';
import { ConfigService } from '../config.service';

/** A place found by its name */
export interface Place {
  name: string;
  region: string | null;
  country: string | null;
  latitude: number;
  longitude: number;
}

/** Weather of the club: places (Open-Meteo, through the API) */
@Injectable({
  providedIn: 'root',
})
export class WeatherService {
  private readonly httpClient = inject(HttpClient);
  private readonly endpoint = inject(ConfigService).get('api.endpoint') + '/weather';

  /** Places whose name matches (2 characters at least), the most relevant first */
  geocode(name: string): Observable<Place[]> {
    return this.httpClient
      .get<{ items: Place[] }>(`${this.endpoint}/geocoding`, { params: { name } })
      .pipe(map((response) => response.items));
  }
}
