import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

import { Details } from './details';
import { provideTestDefaults } from '../../../../../testing/test-providers';

describe('Details', () => {
  let component: Details;
  let fixture: ComponentFixture<Details>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Details],
      providers: [
        provideTestDefaults(),
        { provide: ActivatedRoute, useValue: { params: of({ eventId: '7' }), snapshot: { params: { eventId: '7' } } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Details);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  async function load(eventType: string, participants: unknown[] = []): Promise<void> {
    http.expectOne('http://api.test/event/events/7').flush({ id: 7, title: 'Stage', event_type: eventType });
    http
      .expectOne((req) => req.url === 'http://api.test/event/events/7/participants')
      .flush({ items: participants, total: participants.length });
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('shows the status of each participant and of its registration as badges', async () => {
    await load('other', [
      { id: 1, firstname: 'Ada', lastname: 'L', status: 'active', checkout: { status: 'paid' } },
      { id: 2, firstname: 'Alan', lastname: 'T', status: 'cancelled', checkout: { status: 'pending' } },
    ]);

    const colour = (badge: HTMLElement) =>
      ['green', 'red', 'yellow'].find((c) => badge.className.includes(`bg-${c}-500`)) ?? 'other';
    const badges = () =>
      (Array.from(fixture.nativeElement.querySelectorAll('app-ui-badge')) as HTMLElement[]).map((badge) => [
        badge.textContent?.trim(),
        colour(badge),
      ]);
    // The cells are loaded lazily.
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(badges()).toHaveLength(4);
    });
    expect(badges()).toEqual([
      ['Active', 'green'],
      ['Paid', 'green'],
      ['Cancelled', 'red'],
      ['Pending payment', 'yellow'],
    ]);
  });

  const attendanceButton = () =>
    (Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]).find(
      (button) => button.textContent?.trim() === 'Attendance list',
    );

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('downloads the attendance list of a camp', async () => {
    await load('camp');
    const createObjectURL = vi.fn(() => 'blob:list');
    const revokeObjectURL = vi.fn();
    Object.assign(window.URL, { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    attendanceButton()!.click();
    http
      .expectOne({ method: 'GET', url: 'http://api.test/event/events/7/participants/print' })
      .flush(new Blob(['%PDF']), { headers: { 'Content-Disposition': 'attachment; filename="Stage.pdf"' } });

    expect(click).toHaveBeenCalled();
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe('Stage.pdf');
    click.mockRestore();
  });

  it('has no attendance list for another type of event', async () => {
    await load('competition');
    expect(attendanceButton()).toBeUndefined();
  });
});
