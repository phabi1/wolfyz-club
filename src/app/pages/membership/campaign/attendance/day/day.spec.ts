import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';

import { provideTestDefaults } from '../../../../../../testing/test-providers';
import { AuthService } from '../../../../../services/auth.service';
import { ConfirmDialogService } from '../../../../../services/ui/confirm-dialog.service';
import { Day } from './day';

describe('Day', () => {
  let fixture: ComponentFixture<Day>;
  let http: HttpTestingController;
  const queryParams = new BehaviorSubject<Record<string, string>>({});
  const permissions = signal<string[]>(['membership.attendance.edit']);
  const confirm = vi.fn();
  const at = (hours: number) => Math.floor(new Date(2026, 0, 1, hours).getTime() / 1000);

  // Lessons on Monday (1) and Wednesday (3)
  const lessons = {
    items: [
      { id: 1, campaign_id: 3, title: 'Adultes', day: 1, lesson_start: at(20), lesson_end: at(21) },
      { id: 3, campaign_id: 3, title: 'Confirmés', day: 3, lesson_start: at(19), lesson_end: at(20) },
      { id: 2, campaign_id: 3, title: 'Débutants', day: 3, lesson_start: at(18), lesson_end: at(19) },
    ],
    total: 3,
  };

  // Fictitious members
  const sheet = (lessonId: number, date: string, present: (boolean | null)[], canEdit = true) => ({
    lesson: { id: lessonId, title: '', day: 3, lesson_start: at(18), lesson_end: at(19) },
    date,
    occurrence: present.some((p) => p !== null) ? { id: 40, comment: 'Gymnase B' } : null,
    members: [
      { member_id: 1, firstname: 'Alice', lastname: 'Martin', avatar_url: null, birthdate: null, enrolled: true, present: present[0] },
      { member_id: 2, firstname: 'Bruno', lastname: 'Petit', avatar_url: null, birthdate: null, enrolled: true, present: present[1] },
    ],
    teachers: lessonId === 2 ? [{ user_id: 'coach-1', name: 'Camille Coach' }] : [],
    can_edit: canEdit,
  });

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // Wednesday 9 December 2026
    vi.setSystemTime(new Date(2026, 11, 9, 17));
    queryParams.next({});
    confirm.mockReset();

    await TestBed.configureTestingModule({
      imports: [Day],
      providers: [
        provideTestDefaults(),
        {
          provide: ActivatedRoute,
          useValue: {
            params: of({ campaignId: '3' }),
            queryParams,
            snapshot: { params: { campaignId: '3' } },
          },
        },
        {
          provide: AuthService,
          useValue: {
            permissions,
            hasPermission: (...anyOf: string[]) => anyOf.some((p) => permissions().includes(p)),
          },
        },
        { provide: ConfirmDialogService, useValue: { confirm } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Day);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne((req) => req.url === 'http://api.test/membership/campaigns/3/lessons').flush(lessons);
    http.expectOne((req) => req.url === 'http://api.test/membership/campaigns/3/periods').flush({
      items: [{ id: 5, campaign_id: 3, title: 'Trimestre 1', start_date: 1788220800, end_date: 1796083200 }],
      total: 1,
    });
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  /** readOnly: the lessons the user does not take (can_edit given by the API) */
  async function flushSheets(
    date: string,
    sheets: Record<number, (boolean | null)[]>,
    readOnly: number[] = [],
  ): Promise<void> {
    for (const [lessonId, present] of Object.entries(sheets)) {
      http
        .expectOne(`http://api.test/membership/campaigns/3/lessons/${lessonId}/attendance?date=${date}`)
        .flush(sheet(+lessonId, date, present, !readOnly.includes(+lessonId)));
    }
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const cards = () =>
    Array.from(fixture.nativeElement.querySelectorAll('app-membership-attendance-lesson-card')) as HTMLElement[];
  const buttons = (card: HTMLElement, label: string) =>
    (Array.from(card.querySelectorAll('button')) as HTMLButtonElement[]).filter(
      (button) => (button.getAttribute('aria-label') ?? button.textContent?.trim()) === label,
    );

  it("shows all the members of today's lessons, by lesson", async () => {
    await flushSheets('2026-12-09', { 2: [true, false], 3: [null, null] });

    expect(fixture.nativeElement.textContent).toContain('mercredi 9 décembre 2026');
    expect(cards().length).toBe(2);
    expect(cards()[0].textContent).toContain('Débutants');
    expect(cards()[0].textContent).toContain('1 present, 1 absent');
    expect(cards()[1].textContent).toContain('Confirmés');
    expect(cards()[1].textContent).toContain('2 to take');
    expect(cards()[1].textContent).toContain('Martin Alice');
    expect(cards()[1].textContent).toContain('Petit Bruno');
  });

  it('lists the lessons of the day in the navigation, a chip opening its column', async () => {
    await flushSheets('2026-12-09', { 2: [true, false], 3: [null, null] });

    const chips = Array.from(
      fixture.nativeElement.querySelectorAll('.lesson-chip'),
    ) as HTMLButtonElement[];
    // Only the hours, the title for the tooltip and the screen readers
    expect(chips.map((chip) => chip.textContent!.trim())).toEqual(['18:00 - 19:00', '19:00 - 20:00']);
    expect(chips.map((chip) => chip.title)).toEqual(['Débutants', 'Confirmés']);

    const scrollIntoView = vi.fn();
    cards()[1].scrollIntoView = scrollIntoView;
    chips[1].click();
    expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ inline: 'start' }));
  });

  it('takes the attendance of a lesson in place, with its comment', async () => {
    await flushSheets('2026-12-09', { 2: [true, false], 3: [null, null] });
    const card = cards()[0];
    // The comment is in a dialog, opened from the header of the lesson
    const commentButton = buttons(card, 'Comment')[0];
    expect(commentButton.title).toBe('Gymnase B');

    buttons(card, 'Present')[1].click();
    commentButton.click();
    fixture.detectChanges();
    await fixture.whenStable();
    const dialog = document.querySelector('app-membership-attendance-comment-dialog') as HTMLElement;
    const comment = dialog.querySelector('textarea') as HTMLTextAreaElement;
    expect(comment.value).toBe('Gymnase B');
    comment.value = 'Gymnase C';
    comment.dispatchEvent(new Event('input'));
    (Array.from(dialog.querySelectorAll('button')) as HTMLButtonElement[])
      .find((button) => button.textContent?.trim() === 'OK')!
      .click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(commentButton.title).toBe('Gymnase C');
    });
    buttons(card, 'Save')[0].click();

    const request = http.expectOne('http://api.test/membership/campaigns/3/lessons/2/attendance');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      date: '2026-12-09',
      comment: 'Gymnase C',
      attendances: [
        { member_id: 1, present: true },
        { member_id: 2, present: true },
      ],
    });
    request.flush(sheet(2, '2026-12-09', [true, true]));
    fixture.detectChanges();

    expect(card.textContent).toContain('2 present, 0 absent');
    expect(buttons(card, 'Save')).toEqual([]);
  });

  it('opens a previous lesson from its history', async () => {
    await flushSheets('2026-12-09', { 2: [true, false], 3: [null, null] });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const card = cards()[0];

    (card.querySelector('button[aria-label="Previous lessons"]') as HTMLButtonElement).click();
    http.expectOne('http://api.test/membership/campaigns/3/lessons/2/occurrences').flush({
      items: [
        { id: 41, lesson_id: 2, date: Math.floor(new Date(2026, 11, 9).getTime() / 1000), comment: null, present_nb: 1, recorded_nb: 2 },
        { id: 40, lesson_id: 2, date: Math.floor(new Date(2026, 11, 2).getTime() / 1000), comment: 'Gymnase B', present_nb: 12, recorded_nb: 14 },
      ],
      total: 2,
    });
    fixture.detectChanges();

    const occurrences = Array.from(card.querySelectorAll('.occurrence')) as HTMLButtonElement[];
    expect(occurrences.length).toBe(2);
    expect(occurrences[1].textContent).toContain('12/14');
    expect(occurrences[1].textContent).toContain('Gymnase B');

    occurrences[1].click();
    await vi.waitFor(() => expect(navigate).toHaveBeenCalled());
    expect(navigate.mock.calls[0][1]?.queryParams).toEqual({ date: '2026-12-02' });
  });

  it('asks before leaving a day with an unsaved attendance', async () => {
    await flushSheets('2026-12-09', { 2: [null, null], 3: [null, null] });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    buttons(cards()[0], 'All present')[0].click();
    fixture.detectChanges();

    confirm.mockReturnValue(of(false));
    fixture.componentInstance.shift(1);
    await fixture.whenStable();
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();

    confirm.mockReturnValue(of(true));
    fixture.componentInstance.shift(1);
    await vi.waitFor(() => expect(navigate).toHaveBeenCalled());
    // Next day having lessons: Monday 14
    expect(navigate.mock.calls[0][1]?.queryParams).toEqual({ date: '2026-12-14' });
  });

  it('lets the attendance be taken on an upcoming day (absences known in advance)', async () => {
    await flushSheets('2026-12-09', { 2: [null, null], 3: [null, null] });
    queryParams.next({ date: '2026-12-14' });
    fixture.detectChanges();
    await flushSheets('2026-12-14', { 1: [null, null] });

    expect(cards().length).toBe(1);
    expect(cards()[0].textContent).toContain('Adultes');
    expect(buttons(cards()[0], 'Present').length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Upcoming day');
  });

  it('opens the last day of lessons when there is none today', async () => {
    await flushSheets('2026-12-09', { 2: [null, null], 3: [null, null] });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    // Thursday 10 December: no lesson, the last ones were on Wednesday 9
    vi.setSystemTime(new Date(2026, 11, 10, 17));
    const other = TestBed.createComponent(Day);
    other.detectChanges();
    http.expectOne((req) => req.url === 'http://api.test/membership/campaigns/3/lessons').flush(lessons);
    http.expectOne((req) => req.url === 'http://api.test/membership/campaigns/3/periods').flush({ items: [], total: 0 });
    other.detectChanges();

    await vi.waitFor(() => expect(navigate).toHaveBeenCalled());
    expect(navigate.mock.calls[0][1]?.queryParams).toEqual({ date: '2026-12-09' });
  });

  it('shows the members read only without the edit permission, saying why', async () => {
    permissions.set(['membership.attendance.view']);
    fixture.detectChanges();
    await flushSheets('2026-12-09', { 2: [true, null], 3: [null, null] }, [2, 3]);

    expect(buttons(cards()[0], 'Present')).toEqual([]);
    expect(buttons(cards()[0], 'All present')).toEqual([]);
    expect(cards()[0].textContent).toContain('Martin Alice');
    expect(cards()[0].textContent).toContain('You can view the attendance but not take it.');
    expect(cards()[0].querySelector('[aria-label="Read only"]')).not.toBeNull();
    permissions.set(['membership.attendance.edit']);
  });

  it('lets a coach take the attendance of their lessons only, the others read only', async () => {
    await flushSheets('2026-12-09', { 2: [null, null], 3: [null, null] }, [3]);

    // Their lesson, with its teacher
    expect(cards()[0].textContent).toContain('Camille Coach');
    expect(buttons(cards()[0], 'Present').length).toBe(2);
    expect(cards()[0].querySelector('[aria-label="Read only"]')).toBeNull();
    // A lesson of another teacher (none here)
    expect(cards()[1].textContent).toContain('No teacher');
    expect(buttons(cards()[1], 'Present')).toEqual([]);
    expect(cards()[1].textContent).toContain('Only the teachers of this lesson take its attendance: you can view it.');
  });

  it('explains a date out of the campaign', async () => {
    http
      .expectOne('http://api.test/membership/campaigns/3/lessons/2/attendance?date=2026-12-09')
      .flush(
        { error: 'date_out_of_campaign', message: 'The date 2026-12-09 is not in the campaign.' },
        { status: 400, statusText: 'Bad Request' },
      );
    await flushSheets('2026-12-09', { 3: [null, null] });

    expect(cards()[0].textContent).toContain('This date is not in the campaign.');
  });
});
