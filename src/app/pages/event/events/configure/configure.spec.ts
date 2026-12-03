import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

import { Configure } from './configure';
import { provideTestDefaults } from '../../../../../testing/test-providers';

describe('Configure', () => {
  let component: Configure;
  let fixture: ComponentFixture<Configure>;
  let http: HttpTestingController;

  // 28/12/2026 09:00 and 12:00 UTC, in seconds as the API gives them.
  const start = 1798448400;
  const end = 1798459200;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Configure],
      providers: [
        provideTestDefaults(),
        { provide: ActivatedRoute, useValue: { params: of({ eventId: '23' }) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Configure);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  async function load(): Promise<void> {
    http.expectOne('http://api.test/event/events/23').flush({
      id: 23,
      title: 'Stage',
      event_type: 'camp',
      event_start: start,
      event_end: end,
      tickets: [],
      participant_fields: [],
      payment_methods: [],
      sessions: [{ id: 26, event_id: 23, session_start: start, session_end: end }],
    });
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('saves the dates of the sessions', async () => {
    await load();
    const session = component.model.sessions[0];
    // Seconds read as seconds: not a date of January 1970.
    expect(new Date(session.session_start).getTime()).toBe(start * 1000);

    const newStart = new Date((start + 3600) * 1000);
    session.session_start = `${newStart.getFullYear()}-12-28T${String(newStart.getHours()).padStart(2, '0')}:00`;
    component.onSubmit(new Event('submit'));

    http.expectOne({ method: 'PUT', url: 'http://api.test/event/events/23' }).flush({ id: 23 });
    const req = http.expectOne({ method: 'PUT', url: 'http://api.test/event/events/23/sessions/26' });
    expect(req.request.body).toEqual({ session_start: start + 3600, session_end: end });
  });
});
