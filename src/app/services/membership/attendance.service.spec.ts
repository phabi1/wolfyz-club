import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';

import { provideTestDefaults } from '../../../testing/test-providers';
import { AttendanceService } from './attendance.service';

describe('AttendanceService', () => {
  let service: AttendanceService;
  let http: HttpTestingController;

  const sheet = {
    lesson: { id: 7, title: 'Débutants', day: 3, lesson_start: 1767286800, lesson_end: 1767290400 },
    date: '2026-12-02',
    occurrence: null,
    members: [],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTestDefaults()] });
    service = TestBed.inject(AttendanceService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the sheet of a lesson at a date', async () => {
    const result = firstValueFrom(service.get(3, 7, '2026-12-02'));
    http
      .expectOne('http://api.test/membership/campaigns/3/lessons/7/attendance?date=2026-12-02')
      .flush(sheet);

    const loaded = await result;
    expect(loaded.lesson.lesson_start).toEqual(new Date(1767286800 * 1000));
  });

  it('sends the presences as a list', async () => {
    const result = firstValueFrom(
      service.save(3, 7, { date: '2026-12-02', comment: null, presences: { 1: true, 2: false } }),
    );
    const request = http.expectOne('http://api.test/membership/campaigns/3/lessons/7/attendance');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      date: '2026-12-02',
      comment: null,
      attendances: [
        { member_id: 1, present: true },
        { member_id: 2, present: false },
      ],
    });
    request.flush(sheet);
    await result;
  });

  it('lists the occurrences of a lesson', async () => {
    const history = firstValueFrom(service.occurrences(3, 7));
    http.expectOne('http://api.test/membership/campaigns/3/lessons/7/occurrences').flush({
      items: [{ id: 40, lesson_id: 7, date: 1796169600, comment: null, present_nb: 12, recorded_nb: 14 }],
      total: 1,
    });
    expect((await history)[0].date).toEqual(new Date(1796169600 * 1000));
  });
});
