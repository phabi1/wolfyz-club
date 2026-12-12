import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import type {
  AttendanceMember,
  LessonAttendance,
  LessonOccurrence,
} from '../../../../models/membership/attendance';
import type { Lesson } from '../../../../models/membership/lesson';
import type { Period } from '../../../../models/membership/period';
import { AttendanceService } from '../../../../services/membership/attendance.service';
import { PeriodService } from '../../../../services/membership/period.service';
import { apiErrorMessage } from '../../../../utils/api-error';
import { formatTime, toDateInput } from '../../../../utils/date';
import { AttendanceCommentDialog, type AttendanceCommentDialogData } from '../comment-dialog/comment-dialog';
import { AttendanceMembers } from '../members/members';

type Loaded = { loading: boolean; error: unknown | null; sheet: LessonAttendance | null };

/**
 * A lesson at a date with all its members: the attendance and its comment are
 * taken in place and saved for this lesson only. Also gives the history of the
 * lesson and its attendance register to print.
 */
@Component({
  selector: 'app-membership-attendance-lesson-card',
  imports: [
    AttendanceMembers,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
  ],
  templateUrl: './lesson-card.html',
  styleUrl: './lesson-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttendanceLessonCard {
  private readonly attendanceService = inject(AttendanceService);
  private readonly periodService = inject(PeriodService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  readonly commentLabel = $localize`:@@membership.attendance.comment:Comment`;

  readonly campaignId = input.required<number>();
  readonly lesson = input.required<Lesson>();
  /** YYYY-MM-DD */
  readonly date = input.required<string>();
  /** The user takes the attendance of the lessons they teach (to explain the read only view) */
  readonly coach = input(false);
  /** Periods of the campaign, to print the attendance register */
  readonly periods = input<Period[]>([]);

  /** Another date asked from the history (YYYY-MM-DD) */
  readonly openDate = output<string>();

  /** Presence by member id, as edited (null: not taken yet) */
  readonly presences = signal<Record<number, boolean | null>>({});
  readonly comment = signal('');
  readonly dirty = signal(false);
  readonly saving = signal(false);
  readonly sheet = signal<LessonAttendance | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly historyOpen = signal(false);
  readonly history = signal<LessonOccurrence[] | null>(null);

  /** Decided by the API: the teachers of the lesson and the managers of the campaign take it */
  readonly editable = computed(() => !!this.sheet()?.can_edit);

  /** The teachers, as a line under the title */
  readonly teacherNames = computed(() =>
    (this.sheet()?.teachers ?? []).map((teacher) => teacher.name || teacher.user_id).join(', '),
  );

  /** Why the attendance cannot be taken, when the buttons are not shown */
  readonly readOnlyReason = computed(() => {
    const sheet = this.sheet();
    if (!sheet || sheet.can_edit) {
      return null;
    }
    if (this.coach()) {
      return $localize`:@@membership.attendance.readOnly.notTeacher:Only the teachers of this lesson take its attendance: you can view it.`;
    }
    return $localize`:@@membership.attendance.readOnly.permission:You can view the attendance but not take it.`;
  });

  readonly members = computed<AttendanceMember[]>(() =>
    (this.sheet()?.members ?? []).map((member) => ({
      ...member,
      present: this.presences()[member.member_id] ?? null,
    })),
  );

  readonly presentCount = computed(() => this.count(true));
  readonly absentCount = computed(() => this.count(false));
  readonly pendingCount = computed(() => this.count(null));

  readonly hours = computed(
    () => `${formatTime(this.lesson().lesson_start)} - ${formatTime(this.lesson().lesson_end)}`,
  );

  /** The period of the date first in the print menu */
  readonly sortedPeriods = computed(() => {
    const date = this.date();
    const current = (period: Period) =>
      toDateInput(period.start_date) <= date && date <= toDateInput(period.end_date);
    return [...this.periods()].sort((a, b) => Number(current(b)) - Number(current(a)));
  });

  constructor() {
    const key = computed(() => ({
      campaignId: this.campaignId(),
      lessonId: this.lesson().id,
      date: this.date(),
    }));
    toObservable(key)
      .pipe(
        switchMap(({ campaignId, lessonId, date }) =>
          this.attendanceService.get(campaignId, lessonId, date).pipe(
            map((sheet): Loaded => ({ loading: false, error: null, sheet })),
            catchError((error) => of<Loaded>({ loading: false, error, sheet: null })),
            startWith<Loaded>({ loading: true, error: null, sheet: null }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ loading, error, sheet }) => {
        this.loading.set(loading);
        this.error.set(error ? attendanceErrorMessage(error) : null);
        this.reset(sheet);
      });
  }

  toggle(member: AttendanceMember, present: boolean): void {
    this.presences.update((presences) => ({ ...presences, [member.member_id]: present }));
    this.dirty.set(true);
  }

  setAll(present: boolean): void {
    this.presences.update((presences) =>
      Object.fromEntries(Object.keys(presences).map((id) => [id, present])),
    );
    this.dirty.set(true);
  }

  onComment(comment: string): void {
    this.comment.set(comment);
    this.dirty.set(true);
  }

  /** The comment in a dialog: saved with the attendance, by the Save button */
  openComment(): void {
    this.dialog
      .open<AttendanceCommentDialog, AttendanceCommentDialogData, string>(AttendanceCommentDialog, {
        data: {
          title: `${this.hours()} · ${this.lesson().title}`,
          comment: this.comment(),
          editable: this.editable(),
        },
        width: '420px',
        maxWidth: 'calc(100vw - 1rem)',
      })
      .afterClosed()
      .subscribe((comment) => {
        if (comment !== undefined && comment !== this.comment()) {
          this.onComment(comment);
        }
      });
  }

  save(): void {
    if (!this.sheet()) {
      return;
    }
    // Only the members whose attendance is taken
    const presences = Object.fromEntries(
      Object.entries(this.presences()).filter(([, present]) => present !== null),
    ) as Record<number, boolean>;

    this.saving.set(true);
    this.attendanceService
      .save(this.campaignId(), this.lesson().id, {
        date: this.date(),
        comment: this.comment().trim() || null,
        presences,
      })
      .subscribe({
        next: (saved) => {
          this.saving.set(false);
          this.reset(saved);
          if (this.historyOpen()) {
            this.loadHistory();
          }
          this.snackBar.open(
            $localize`:@@membership.attendance.savedLesson:Attendance of ${this.lesson().title}:lesson: saved`,
            undefined,
            { duration: 3000 },
          );
        },
        error: (error) => {
          this.saving.set(false);
          this.error.set(attendanceErrorMessage(error));
        },
      });
  }

  toggleHistory(): void {
    this.historyOpen.update((open) => !open);
    if (this.historyOpen() && this.history() === null) {
      this.loadHistory();
    }
  }

  isCurrent(occurrence: LessonOccurrence): boolean {
    return toDateInput(occurrence.date) === this.date();
  }

  openOccurrence(occurrence: LessonOccurrence): void {
    this.openDate.emit(toDateInput(occurrence.date));
  }

  formatOccurrenceDate(occurrence: LessonOccurrence): string {
    return new Intl.DateTimeFormat('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(occurrence.date);
  }

  print(period: Period): void {
    this.periodService.print(this.campaignId(), period.id, this.lesson().id).subscribe({
      error: (error) => this.snackBar.open(apiErrorMessage(error), undefined, { duration: 5000 }),
    });
  }

  private loadHistory(): void {
    this.attendanceService.occurrences(this.campaignId(), this.lesson().id).subscribe({
      next: (history) => this.history.set(history),
      error: (error) => {
        this.history.set([]);
        this.error.set(apiErrorMessage(error));
      },
    });
  }

  private reset(sheet: LessonAttendance | null): void {
    this.sheet.set(sheet);
    this.presences.set(
      Object.fromEntries((sheet?.members ?? []).map((member) => [member.member_id, member.present])),
    );
    this.comment.set(sheet?.occurrence?.comment ?? '');
    this.dirty.set(false);
  }

  private count(value: boolean | null): number {
    return Object.values(this.presences()).filter((present) => present === value).length;
  }
}

/** Messages of the errors of the attendance API (by code), or the generic message */
function attendanceErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse && typeof error.error?.error === 'string') {
    switch (error.error.error) {
      case 'date_out_of_campaign':
        return $localize`:@@membership.attendance.error.dateOutOfCampaign:This date is not in the campaign.`;
      case 'lesson_not_found':
        return $localize`:@@membership.attendance.error.lessonNotFound:This lesson does not exist anymore.`;
      case 'not_teacher':
        return $localize`:@@membership.attendance.error.notTeacher:Only the teachers of this lesson take its attendance.`;
      case 'member_not_enrolled':
        return $localize`:@@membership.attendance.error.memberNotEnrolled:A member is not enrolled in this lesson anymore: reload the page.`;
    }
  }
  if (error instanceof HttpErrorResponse && error.status === 403) {
    return $localize`:@@membership.attendance.error.forbidden:You are not allowed to take the attendance: sign in again if your permissions changed.`;
  }
  return apiErrorMessage(error);
}
