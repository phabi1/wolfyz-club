import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { provideTestDefaults } from '../../../../../testing/test-providers';
import { LessonTeachers } from './teachers';

describe('LessonTeachers', () => {
  let fixture: ComponentFixture<LessonTeachers>;
  let http: HttpTestingController;
  const teachersUrl = 'http://api.test/membership/campaigns/3/lessons/7/teachers';
  // Fictitious accounts
  const camille = { user_id: 'coach-1', name: 'Camille Coach', email: 'camille@example.com' };
  const coaches = [
    { id: 'coach-2', name: 'Alex', firstname: 'Alex', lastname: 'Nouveau', email: 'alex@example.com' },
    { id: 'coach-1', name: 'Camille Coach', firstname: 'Camille', lastname: 'Coach', email: 'camille@example.com' },
  ];

  async function create(editable: boolean): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [LessonTeachers],
      providers: [provideTestDefaults()],
    }).compileComponents();
    fixture = TestBed.createComponent(LessonTeachers);
    http = TestBed.inject(HttpTestingController);
    fixture.componentRef.setInput('campaignId', 3);
    fixture.componentRef.setInput('lessonId', 7);
    fixture.componentRef.setInput('editable', editable);
    fixture.detectChanges();
  }

  afterEach(() => http.verify());

  it('shows the teachers read only, without asking for the coaches', async () => {
    await create(false);
    http.expectOne(teachersUrl).flush({ items: [camille], total: 1 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Camille Coach');
    expect(fixture.nativeElement.querySelector('mat-select')).toBeNull();
  });

  it('says when the lesson has no teacher', async () => {
    await create(false);
    http.expectOne(teachersUrl).flush({ items: [], total: 0 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No teacher');
  });

  it('lets a manager pick the teachers among the coaches, saved when the list closes', async () => {
    await create(true);
    http.expectOne(teachersUrl).flush({ items: [camille], total: 1 });
    http.expectOne('http://auth.test/api/coaches').flush({ items: coaches, total: 2 });
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(component.options().map((option) => option.name)).toEqual(['Alex Nouveau', 'Camille Coach']);

    // Closed without change: nothing saved
    component.onOpenedChange(false);
    http.expectNone(teachersUrl);

    component.selected.set(['coach-1', 'coach-2']);
    component.onOpenedChange(false);
    const request = http.expectOne((req) => req.method === 'PUT' && req.url === teachersUrl);
    expect(request.request.body).toEqual({
      teachers: [
        { user_id: 'coach-2', name: 'Alex Nouveau', email: 'alex@example.com' },
        { user_id: 'coach-1', name: 'Camille Coach', email: 'camille@example.com' },
      ],
    });
    request.flush({ items: [{ user_id: 'coach-2', name: 'Alex Nouveau' }, camille], total: 2 });

    expect(component.names()).toBe('Alex Nouveau, Camille Coach');
  });

  it('keeps a teacher who is not a coach anymore until removed', async () => {
    await create(true);
    http.expectOne(teachersUrl).flush({ items: [{ user_id: 'old', name: 'Dominique Ancien', email: null }], total: 1 });
    http.expectOne('http://auth.test/api/coaches').flush({ items: coaches, total: 2 });

    expect(fixture.componentInstance.options().map((option) => option.user_id)).toEqual(['coach-2', 'coach-1', 'old']);
  });
});
