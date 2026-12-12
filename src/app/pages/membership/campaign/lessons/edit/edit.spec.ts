import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { Dispatcher } from '@ngrx/signals/events';

import { provideTestDefaults } from '../../../../../../testing/test-providers';
import { Edit } from './edit';

describe('Edit lesson', () => {
  let fixture: ComponentFixture<Edit>;
  let http: HttpTestingController;
  const lessonUrl = 'http://api.test/membership/campaigns/3/lessons/7';
  const teachersUrl = `${lessonUrl}/teachers`;
  const at = (hours: number) => Math.floor(new Date(2026, 0, 7, hours).getTime() / 1000);
  // Fictitious lesson and accounts
  const lesson = { id: 7, campaign_id: 3, title: 'Débutants', day: 3, lesson_start: at(18), lesson_end: at(19), age_min: 6, age_max: 10, participant_max: 20 };
  const coaches = [
    { id: 'coach-2', name: 'Alex', firstname: 'Alex', lastname: 'Nouveau', email: 'alex@example.com' },
    { id: 'coach-1', name: 'Camille', firstname: 'Camille', lastname: 'Coach', email: 'camille@example.com' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Edit],
      providers: [
        provideTestDefaults(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { pathFromRoot: [{ paramMap: new Map([['campaignId', '3'], ['lessonId', '7']]) }] } },
        },
        { provide: Dispatcher, useValue: { dispatch: vi.fn() } },
      ],
    })
      .overrideProvider(MatDialog, {
        useValue: { open: () => ({ afterClosed: () => ({ subscribe: () => {} }), close: () => {} }) },
      })
      .compileComponents();
    TestBed.inject(Router).navigate = vi.fn().mockResolvedValue(true);

    fixture = TestBed.createComponent(Edit);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  async function open(teachers: unknown): Promise<void> {
    http.expectOne(lessonUrl).flush(lesson);
    const request = http.expectOne(teachersUrl);
    if (teachers === 'error') {
      request.flush({}, { status: 500, statusText: 'Error' });
    } else {
      request.flush({ items: teachers, total: 1 });
    }
    http.expectOne('http://auth.test/api/coaches').flush({ items: coaches, total: 2 });
    await fixture.whenStable();
  }

  const teachersField = () => fixture.componentInstance.fields.find((field) => field.key === 'teachers')!;

  it('picks the teachers among the coaches, saved with the lesson', async () => {
    await open([{ user_id: 'coach-1', name: 'Camille Coach' }]);

    expect(teachersField().hide).toBe(false);
    expect(teachersField().props!.options).toEqual([
      { label: 'Alex Nouveau', value: 'coach-2' },
      { label: 'Camille Coach', value: 'coach-1' },
    ]);
    expect(fixture.componentInstance.model.teachers).toEqual(['coach-1']);

    fixture.componentInstance.model.teachers = ['coach-2'];
    const submitted = fixture.componentInstance.onSubmit();
    http.expectOne((req) => req.method === 'PUT' && req.url === lessonUrl).flush(lesson);
    const request = await vi.waitFor(() =>
      http.expectOne((req) => req.method === 'PUT' && req.url === teachersUrl),
    );
    expect(request.request.body).toEqual({
      teachers: [{ user_id: 'coach-2', name: 'Alex Nouveau', email: 'alex@example.com' }],
    });
    request.flush({ items: [{ user_id: 'coach-2', name: 'Alex Nouveau' }], total: 1 });
    await submitted;
  });

  it('leaves the teachers alone when they did not change', async () => {
    await open([{ user_id: 'coach-1', name: 'Camille Coach' }]);

    const submitted = fixture.componentInstance.onSubmit();
    http.expectOne((req) => req.method === 'PUT' && req.url === lessonUrl).flush(lesson);
    await submitted;
    http.expectNone(teachersUrl);
  });

  it('hides the teachers when they cannot be read, not to remove them', async () => {
    await open('error');

    expect(teachersField().hide).toBe(true);
  });
});
