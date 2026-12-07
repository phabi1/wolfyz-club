import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ConfigService } from '../config.service';

/** Registrations (checkouts) of an event: one per person who registered. */
@Injectable({
  providedIn: 'root',
})
export class CheckoutService {
  private readonly httpClient = inject(HttpClient);
  private readonly endpoint: string = inject(ConfigService).get('api.endpoint');

  /**
   * Marks a registration as paid when its payment arrives outside of
   * HelloAsso (check, bank transfer: reference EVT-<checkout id>).
   */
  public markAsPaid(eventId: number, checkoutId: number): Observable<{ success: boolean }> {
    return this.httpClient.post<{ success: boolean }>(
      `${this.endpoint}/event/events/${eventId}/checkouts/${checkoutId}/paid`,
      {},
    );
  }

  /**
   * Cancels participants of a registration. The registration is cancelled
   * too when none of its participants is left.
   */
  public cancelParticipants(
    eventId: number,
    checkoutId: number,
    participantIds: number[],
  ): Observable<{ success: boolean }> {
    return this.httpClient.post<{ success: boolean }>(
      `${this.endpoint}/event/events/${eventId}/checkouts/${checkoutId}/cancel`,
      { participant_ids: participantIds },
    );
  }
}
