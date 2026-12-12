import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import type { AppNotification, NotificationPage } from '../../models/notification/notification';
import { ConfigService } from '../config.service';

/**
 * Inbox of the signed-in user on the notifications service
 * (config "notifications.endpoint", access token sent by the OAuth
 * interceptor). Without an endpoint the inbox is disabled.
 */
@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly httpClient = inject(HttpClient);
  private readonly endpoint: string | null = this.normalize(inject(ConfigService).get('notifications.endpoint'));

  /** Whether the notifications service is configured. */
  readonly enabled = this.endpoint !== null;

  /** Most recent first; "before" is the "next" of the previous page. */
  list(options: { before?: string | null; limit?: number } = {}): Observable<NotificationPage> {
    const params: Record<string, string> = { limit: String(options.limit ?? 20) };
    if (options.before) {
      params['before'] = options.before;
    }
    return this.httpClient
      .get<{ items: any[]; unread_count: number; next: string | null }>(this.url(''), { params })
      .pipe(
        map((response) => ({
          items: response.items.map((item) => this.unserialize(item)),
          unreadCount: response.unread_count,
          next: response.next,
        })),
      );
  }

  unreadCount(): Observable<number> {
    return this.httpClient.get<{ count: number }>(this.url('/unread-count')).pipe(map((response) => response.count));
  }

  /** @returns the number of unread notifications left */
  markRead(id: string): Observable<number> {
    return this.httpClient
      .post<{ unread_count: number }>(this.url(`/${encodeURIComponent(id)}/read`), null)
      .pipe(map((response) => response.unread_count));
  }

  markAllRead(): Observable<void> {
    return this.httpClient.post<unknown>(this.url('/read-all'), null).pipe(map(() => undefined));
  }

  /** @returns the number of unread notifications left */
  remove(id: string): Observable<number> {
    return this.httpClient
      .delete<{ unread_count: number }>(this.url(`/${encodeURIComponent(id)}`))
      .pipe(map((response) => response.unread_count));
  }

  private url(path: string): string {
    if (this.endpoint === null) {
      throw new Error('The notifications service is not configured (notifications.endpoint)');
    }
    return `${this.endpoint}/me/notifications${path}`;
  }

  private normalize(endpoint: unknown): string | null {
    return typeof endpoint === 'string' && endpoint.trim() ? endpoint.trim().replace(/\/+$/, '') : null;
  }

  private unserialize(item: any): AppNotification {
    return {
      id: item.id,
      type: item.type,
      title: item.title ?? '',
      body: item.body ?? null,
      link: item.link ?? null,
      data: item.data && typeof item.data === 'object' ? item.data : {},
      read: !!item.read,
      readAt: item.read_at ? new Date(item.read_at) : null,
      createdAt: new Date(item.created_at),
    };
  }
}
