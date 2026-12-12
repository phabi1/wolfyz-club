import { CdkTrapFocus } from '@angular/cdk/a11y';
import { CdkConnectedOverlay, CdkOverlayOrigin, type ConnectedPosition } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  LOCALE_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import type { AppNotification } from '../../../models/notification/notification';
import { AuthService } from '../../../services/auth.service';
import { NotificationService } from '../../../services/notification/notification.service';

/** Unread count refreshed this often while the page is visible. */
export const NOTIFICATION_POLL_MS = 60_000;

/**
 * Bell of the notifications of the signed-in user: the unread count on the
 * button, the inbox in a panel (open a notification to mark it as read and
 * follow its link, remove it, mark everything as read). Hidden when the
 * notifications service is not configured.
 */
@Component({
  selector: 'app-notification-bell',
  imports: [
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    CdkTrapFocus,
    MatBadgeModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './bell.html',
  styleUrl: './bell.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationBell {
  private readonly service = inject(NotificationService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly relativeTime = new Intl.RelativeTimeFormat(inject(LOCALE_ID), { numeric: 'auto' });

  readonly enabled = this.service.enabled;

  readonly open = signal(false);
  readonly unreadCount = signal(0);
  readonly items = signal<AppNotification[]>([]);
  readonly next = signal<string | null>(null);
  readonly loading = signal(false);
  readonly error = signal(false);

  /** Shown on the badge: at most "99+". */
  readonly badge = computed(() => {
    const count = this.unreadCount();
    return count > 99 ? '99+' : count > 0 ? String(count) : null;
  });

  readonly buttonLabel = computed(() => {
    const count = this.unreadCount();
    return count > 0
      ? $localize`:@@notification.bell.unread:Notifications (${count}:count: unread)`
      : $localize`:@@notification.bell.label:Notifications`;
  });

  readonly positions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 8 },
    { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 8 },
    { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 8 },
  ];

  constructor() {
    if (!this.enabled) {
      return;
    }
    this.refreshCount();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.refreshCount();
      }
    }, NOTIFICATION_POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        this.refreshCount();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    });
  }

  toggle(): void {
    if (this.open()) {
      this.close();
      return;
    }
    this.open.set(true);
    this.load();
  }

  close(): void {
    this.open.set(false);
  }

  /** First page again (on opening, or after an error). */
  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.service.list().subscribe({
      next: (page) => {
        this.items.set(page.items);
        this.next.set(page.next);
        this.unreadCount.set(page.unreadCount);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  loadMore(): void {
    const before = this.next();
    if (!before || this.loading()) {
      return;
    }
    this.loading.set(true);
    this.service.list({ before }).subscribe({
      next: (page) => {
        this.items.update((items) => [...items, ...page.items]);
        this.next.set(page.next);
        this.unreadCount.set(page.unreadCount);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  /** Marks it as read, then follows its link (if any). */
  select(notification: AppNotification): void {
    if (!notification.read) {
      this.setRead(notification.id);
      this.service.markRead(notification.id).subscribe({
        next: (count) => this.unreadCount.set(count),
      });
    }
    if (notification.link) {
      this.close();
      this.follow(notification.link);
    }
  }

  markAllRead(): void {
    this.items.update((items) => items.map((item) => (item.read ? item : { ...item, read: true, readAt: new Date() })));
    this.unreadCount.set(0);
    this.service.markAllRead().subscribe({ error: () => this.load() });
  }

  remove(notification: AppNotification, event: Event): void {
    event.stopPropagation();
    this.items.update((items) => items.filter((item) => item.id !== notification.id));
    this.service.remove(notification.id).subscribe({
      next: (count) => this.unreadCount.set(count),
      error: () => this.load(),
    });
  }

  /** "il y a 5 minutes", "hier"… */
  ago(date: Date): string {
    const seconds = Math.round((date.getTime() - Date.now()) / 1000);
    const units: [Intl.RelativeTimeFormatUnit, number][] = [
      ['year', 31_536_000],
      ['month', 2_592_000],
      ['week', 604_800],
      ['day', 86_400],
      ['hour', 3_600],
      ['minute', 60],
    ];
    for (const [unit, size] of units) {
      if (Math.abs(seconds) >= size) {
        return this.relativeTime.format(Math.round(seconds / size), unit);
      }
    }
    return this.relativeTime.format(0, 'second');
  }

  private refreshCount(): void {
    if (!this.auth.isLoggedIn()) {
      return;
    }
    this.service.unreadCount().subscribe({
      next: (count) => this.unreadCount.set(count),
      // Service down: the bell keeps its last count
      error: () => undefined,
    });
  }

  private setRead(id: string): void {
    this.items.update((items) =>
      items.map((item) => (item.id === id ? { ...item, read: true, readAt: new Date() } : item)),
    );
  }

  /** Paths and URLs of the club in the application, others in a new tab. */
  private follow(link: string): void {
    let url: URL;
    try {
      url = new URL(link, window.location.origin);
    } catch {
      return;
    }
    if (url.origin === window.location.origin) {
      this.router.navigateByUrl(url.pathname + url.search + url.hash);
    } else if (url.protocol === 'https:' || url.protocol === 'http:') {
      window.open(url.href, '_blank', 'noopener');
    }
  }
}
