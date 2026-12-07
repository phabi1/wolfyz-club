import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import type { Wheel } from '../../models/membership/wheel';
import { ConfigService } from '../config.service';

@Injectable({
  providedIn: 'root',
})
export class WheelService {
  private readonly endpoint: string = '';

  constructor(
    private httpClient: HttpClient,
    private configService: ConfigService,
  ) {
    this.endpoint = this.configService.get('api.endpoint');
  }

  public items(): Observable<{ items: Wheel[]; total: number }> {
    return this.httpClient
      .get<{ items: Wheel[]; total: number }>(`${this.endpoint}/membership/wheels`)
      .pipe(map((response) => ({ ...response, items: response.items.map(unserializeWheel) })));
  }
}

/**
 * The API gives the integer fields as integers, NULL included: the first
 * wheels (no parent) come with a parent_id of 0
 */
export function unserializeWheel(wheel: Wheel): Wheel {
  return { ...wheel, parent_id: wheel.parent_id || null };
}
