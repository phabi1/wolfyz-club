import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { ConfigService } from '../../../services/config.service';
import { NotificationBell } from './bell';

const ENDPOINT = 'https://notifications.test';

function item(id: string, read = false, link: string | null = null) {
  return {
    id,
    type: 'test',
    title: `Title ${id}`,
    body: `Body ${id}`,
    link,
    data: {},
    read,
    read_at: read ? '2026-12-12T10:00:00+00:00' : null,
    created_at: new Date(Date.now() - 5 * 60_000).toISOString(),
  };
}

describe('NotificationBell', () => {
  let http: HttpTestingController;
  const navigateByUrl = vi.fn();

  function setup(endpoint: string | null = ENDPOINT) {
    const config = new ConfigService();
    config.load(endpoint ? { notifications: { endpoint } } : {});
    TestBed.configureTestingModule({
      imports: [NotificationBell],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ConfigService, useValue: config },
        { provide: AuthService, useValue: { isLoggedIn: () => true } },
        { provide: Router, useValue: { navigateByUrl } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(NotificationBell);
    fixture.detectChanges();
    return fixture;
  }

  function panel(): HTMLElement | null {
    return document.querySelector('.panel');
  }

  beforeEach(() => navigateByUrl.mockReset());

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  it('is hidden without notifications service', () => {
    const fixture = setup(null);

    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });

  it('shows the unread count on the bell', async () => {
    const fixture = setup();
    http.expectOne(`${ENDPOINT}/me/notifications/unread-count`).flush({ success: true, count: 3 });
    await fixture.whenStable();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button.bell');
    expect(button.getAttribute('aria-label')).toContain('3');
    expect(button.textContent).toContain('3');
  });

  it('lists the notifications, marks one as read and follows its link', async () => {
    const fixture = setup();
    http.expectOne(`${ENDPOINT}/me/notifications/unread-count`).flush({ success: true, count: 1 });

    fixture.nativeElement.querySelector('button.bell').click();
    http
      .expectOne((request) => request.url === `${ENDPOINT}/me/notifications` && request.params.get('limit') === '20')
      .flush({ success: true, items: [item('a', false, '/membership'), item('b', true)], unread_count: 1, next: null });
    fixture.detectChanges();
    await fixture.whenStable();

    const items = panel()!.querySelectorAll('.item');
    expect(items.length).toBe(2);
    expect(items[0].classList).toContain('unread');
    expect(items[0].textContent).toContain('Title a');
    expect(items[0].textContent).toMatch(/5 min/);

    (items[0].querySelector('.item-main') as HTMLButtonElement).click();
    const read = http.expectOne(`${ENDPOINT}/me/notifications/a/read`);
    expect(read.request.method).toBe('POST');
    read.flush({ success: true, unread_count: 0 });
    expect(navigateByUrl).toHaveBeenCalledWith('/membership');
    expect(fixture.componentInstance.open()).toBe(false);
    expect(fixture.componentInstance.unreadCount()).toBe(0);
  });

  it('marks everything as read and removes a notification', async () => {
    const fixture = setup();
    http.expectOne(`${ENDPOINT}/me/notifications/unread-count`).flush({ success: true, count: 2 });
    fixture.componentInstance.toggle();
    http
      .expectOne((request) => request.url === `${ENDPOINT}/me/notifications`)
      .flush({ success: true, items: [item('a'), item('b')], unread_count: 2, next: 'cursor-1' });
    fixture.detectChanges();
    await fixture.whenStable();

    (panel()!.querySelector('.read-all') as HTMLButtonElement).click();
    http.expectOne(`${ENDPOINT}/me/notifications/read-all`).flush({ success: true, updated: 2, unread_count: 0 });
    fixture.detectChanges();
    expect(panel()!.querySelectorAll('.item.unread').length).toBe(0);

    (panel()!.querySelector('.remove') as HTMLButtonElement).click();
    const removal = http.expectOne(`${ENDPOINT}/me/notifications/a`);
    expect(removal.request.method).toBe('DELETE');
    removal.flush({ success: true, unread_count: 0 });
    fixture.detectChanges();
    expect(panel()!.querySelectorAll('.item').length).toBe(1);

    // Older page
    (panel()!.querySelector('.more button') as HTMLButtonElement).click();
    http
      .expectOne((request) => request.url === `${ENDPOINT}/me/notifications` && request.params.get('before') === 'cursor-1')
      .flush({ success: true, items: [item('c', true)], unread_count: 0, next: null });
    fixture.detectChanges();
    expect(panel()!.querySelectorAll('.item').length).toBe(2);
    expect(panel()!.querySelector('.more')).toBeNull();
  });

  it('offers to retry when the inbox cannot be loaded', async () => {
    const fixture = setup();
    http.expectOne(`${ENDPOINT}/me/notifications/unread-count`).flush({ success: true, count: 0 });
    fixture.componentInstance.toggle();
    http
      .expectOne((request) => request.url === `${ENDPOINT}/me/notifications`)
      .flush(null, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(panel()!.textContent).toContain('could not be loaded');
  });
});
