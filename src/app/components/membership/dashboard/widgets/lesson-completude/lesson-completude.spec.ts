import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LessonCompletude } from './lesson-completude';
import { provideTestDefaults } from '../../../../../../testing/test-providers';
import { DASHBOARD_SOURCE_PARAMS } from '../../../../ui/dashboard/widget-registry';

describe('LessonCompletude', () => {
  let fixture: ComponentFixture<LessonCompletude>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LessonCompletude],
      providers: [provideTestDefaults(), { provide: DASHBOARD_SOURCE_PARAMS, useValue: { campaign_id: 3 } }],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(LessonCompletude);
    fixture.componentRef.setInput('source', 'lessons-completude');
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows the participants of each lesson of the campaign', async () => {
    const start = new Date(2026, 0, 5, 18, 0).getTime() / 1000;
    const end = new Date(2026, 0, 5, 19, 30).getTime() / 1000;
    http.expectOne('http://api.test/dashboards/sources/lessons-completude?campaign_id=3').flush({
      data: {
        lessons: [{ id: 1, day: 1, lesson_start: start, lesson_end: end, participant_max: 12, participant_nb: 5 }],
      },
    });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.lessons()).toEqual([
      { id: 1, title: 'Lundi 18:00 - 19:30', participant_max: 12, participant_nb: 5 },
    ]);
    expect(fixture.nativeElement.textContent).toContain('5/12');
  });
});
