import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, distinctUntilChanged, firstValueFrom, map, of, startWith, switchMap } from 'rxjs';
import { AttendanceLessonCard } from '../../../../../components/membership/attendance/lesson-card/lesson-card';
import { Header } from '../../../../../components/ui/page/header/header';
import type { Lesson } from '../../../../../models/membership/lesson';
import { AuthService } from '../../../../../services/auth.service';
import type { Period } from '../../../../../models/membership/period';
import { LessonService } from '../../../../../services/membership/lesson.service';
import { PeriodService } from '../../../../../services/membership/period.service';
import { apiErrorMessage } from '../../../../../utils/api-error';
import { ConfirmDialogService } from '../../../../../services/ui/confirm-dialog.service';
import { formatTime, fromDateInput, toDateInput } from '../../../../../utils/date';
import { addDays, lastLessonDate } from '../../../../../utils/lesson';
import { campaignId$, campaignIdSnapshot } from '../../../../../utils/route';
import type { LeavableComponent } from '../../../../../guards/unsaved-changes-guard';

type LessonsState = { loading: boolean; error: string | null; lessons: Lesson[] };

/**
 * Attendance register: the lessons of a day (today by default) with all their
 * members, to take the attendance, with the history and the register to print
 */
@Component({
  selector: 'app-pages-membership-campaign-attendance-day',
  imports: [
    Header,
    AttendanceLessonCard,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatIconModule,
  ],
  templateUrl: './day.html',
  styleUrl: './day.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:resize)': 'updateNavigation()' },
})
export class Day implements LeavableComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly lessonService = inject(LessonService);
  private readonly periodService = inject(PeriodService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly authService = inject(AuthService);
  /**
   * A coach takes the attendance of the lessons they teach, the others are
   * read only (decided by the API for each lesson). Reactive: the permissions
   * may arrive after the page (token refresh)
   */
  readonly coach = computed(() => this.authService.hasPermission('membership.attendance.edit'));
  readonly campaignId = campaignIdSnapshot(this.route);

  private readonly cards = viewChildren(AttendanceLessonCard);

  /** The line of columns: 4 visible at most (1 on a phone), the others reached by scrolling */
  private readonly columns = viewChild<ElementRef<HTMLElement>>('columns');
  /** Indexes of the lessons whose column is visible */
  readonly visible = signal<number[]>([]);
  readonly canScrollBack = signal(false);
  readonly canScrollForward = signal(false);

  readonly today = toDateInput(new Date());

  private readonly date$ = this.route.queryParams.pipe(
    map((params) => {
      const date = fromDateInput(params['date']);
      return date ? toDateInput(date) : this.today;
    }),
    distinctUntilChanged(),
  );

  /** A day chosen in the URL: otherwise today, or the last day of lessons */
  private readonly chosen = toSignal(
    this.route.queryParams.pipe(map((params) => !!fromDateInput(params['date']))),
    { initialValue: false },
  );

  /** The day shown, YYYY-MM-DD (`date` query parameter) */
  readonly date = toSignal(this.date$, { initialValue: this.today });

  readonly dateValue = computed(() => fromDateInput(this.date())!);
  readonly isToday = computed(() => this.date() === this.today);
  readonly future = computed(() => this.date() > this.today);

  readonly dateLabel = computed(() =>
    new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' }).format(this.dateValue()),
  );

  /** The lessons of the campaign: loaded once, the days are computed from them */
  readonly lessonsState = toSignal(
    campaignId$(this.route).pipe(
      switchMap((campaignId) =>
        this.lessonService.items(campaignId, { size: 100 }).pipe(
          map((response): LessonsState => ({ loading: false, error: null, lessons: response.items })),
          catchError((error) =>
            of<LessonsState>({ loading: false, error: apiErrorMessage(error), lessons: [] }),
          ),
          startWith<LessonsState>({ loading: true, error: null, lessons: [] }),
        ),
      ),
    ),
    { initialValue: { loading: true, error: null, lessons: [] } as LessonsState },
  );

  /** Periods of the campaign, to print the attendance register (unavailable on error) */
  readonly periods = toSignal(
    campaignId$(this.route).pipe(
      switchMap((campaignId) =>
        this.periodService.items(campaignId, { size: 100 }).pipe(
          map((response) => response.items),
          catchError(() => of([] as Period[])),
        ),
      ),
    ),
    { initialValue: [] as Period[] },
  );

  /** Without lessons today, opens the last day of lessons rather than an empty page */
  private readonly lastDayOfLessons = effect(() => {
    const state = this.lessonsState();
    if (state.loading || this.chosen() || this.lessons().length) {
      return;
    }
    const days = [...this.lessonDays()];
    if (days.length) {
      const last = days.map((day) => lastLessonDate(day)).sort().pop()!;
      untracked(() => void this.goTo(last, true));
    }
  });

  /** Week days (0 = Sunday) having lessons */
  private readonly lessonDays = computed(
    () => new Set(this.lessonsState().lessons.map((lesson) => lesson.day % 7)),
  );

  readonly lessons = computed(() => {
    const day = this.dateValue().getDay();
    return this.lessonsState()
      .lessons.filter((lesson) => lesson.day % 7 === day)
      .sort(
        (a, b) =>
          a.lesson_start.getTime() - b.lesson_start.getTime() || a.title.localeCompare(b.title),
      );
  });

  constructor() {
    // Columns shown after a load, another day...
    afterRenderEffect(() => {
      this.lessons();
      this.updateNavigation();
    });
  }

  /** The previous or next day having lessons (or simply the next day when there is none) */
  shift(direction: 1 | -1): void {
    const days = this.lessonDays();
    let date = this.dateValue();
    for (let i = 0; i < 7; i++) {
      date = addDays(date, direction);
      if (!days.size || days.has(date.getDay())) {
        break;
      }
    }
    void this.goTo(toDateInput(date));
  }

  onDateChange(date: Date | null): void {
    if (date) {
      void this.goTo(toDateInput(date));
    }
  }

  goToToday(): void {
    void this.goTo(this.today, true);
  }

  /** A date picked in the history of a lesson */
  openDate(date: string): void {
    void this.goTo(date);
  }

  /** Which columns are visible and whether there are some hidden on each side */
  updateNavigation(): void {
    const container = this.columns()?.nativeElement;
    if (!container) {
      this.visible.set([]);
      this.canScrollBack.set(false);
      this.canScrollForward.set(false);
      return;
    }
    const bounds = container.getBoundingClientRect();
    const visible: number[] = [];
    Array.from(container.children).forEach((child, index) => {
      const rect = child.getBoundingClientRect();
      // Mostly in view (the scroll snaps to the columns)
      if (rect.left >= bounds.left - rect.width / 2 && rect.right <= bounds.right + rect.width / 2) {
        visible.push(index);
      }
    });
    this.visible.set(visible);
    this.canScrollBack.set(container.scrollLeft > 1);
    this.canScrollForward.set(
      container.scrollLeft + container.clientWidth < container.scrollWidth - 1,
    );
  }

  /** Shows the previous or the next lessons, a screen at a time */
  scrollColumns(direction: -1 | 1): void {
    const container = this.columns()?.nativeElement;
    container?.scrollBy({ left: direction * container.clientWidth, behavior: 'smooth' });
  }

  showLesson(index: number): void {
    const column = this.columns()?.nativeElement.children.item(index);
    column?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
  }

  /** Only the hours in the chips: the title is in the column */
  hours(lesson: Lesson): string {
    return `${formatTime(lesson.lesson_start)} - ${formatTime(lesson.lesson_end)}`;
  }

  /** Confirms leaving the day when an attendance is not saved (see unsavedChangesGuard) */
  async canLeave(): Promise<boolean> {
    if (!this.cards().some((card) => card.dirty())) {
      return true;
    }
    return firstValueFrom(
      this.confirmDialog.confirm({
        title: $localize`:@@membership.attendance.unsaved.title:Unsaved attendance`,
        message: $localize`:@@membership.attendance.unsaved.message:The attendance of this date is not saved. Leave it anyway?`,
        confirmLabel: $localize`:@@membership.attendance.unsaved.confirm:Leave`,
        confirmColor: 'warn',
      }),
    );
  }

  /** `keepDate`: the date stays in the URL even for today (chosen, not the default) */
  private async goTo(date: string, keepDate = false): Promise<void> {
    if (date === this.date() || !(await this.canLeave())) {
      return;
    }
    await this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { date: date === this.today && !keepDate ? null : date },
      replaceUrl: true,
    });
  }
}

