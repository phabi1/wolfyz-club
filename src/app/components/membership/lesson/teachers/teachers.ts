import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import type { LessonTeacher } from '../../../../models/membership/attendance';
import type { Coach } from '../../../../models/user/user';
import { AttendanceService } from '../../../../services/membership/attendance.service';
import { UserService } from '../../../../services/user/user.service';
import { apiErrorMessage } from '../../../../utils/api-error';

/** The name of a coach, as kept for the lesson */
export function coachName(coach: Coach): string {
  const name = [coach.firstname, coach.lastname].filter(Boolean).join(' ');
  return name || coach.name || coach.email || coach.id;
}

/**
 * The teachers of a lesson: they take its attendance. The managers of the
 * campaign pick them among the coaches (users who can take the attendance),
 * saved when the list closes.
 */
@Component({
  selector: 'app-membership-lesson-teachers',
  imports: [MatFormFieldModule, MatIconModule, MatSelectModule],
  templateUrl: './teachers.html',
  styleUrl: './teachers.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LessonTeachers {
  private readonly attendanceService = inject(AttendanceService);
  private readonly userService = inject(UserService);
  private readonly snackBar = inject(MatSnackBar);

  readonly campaignId = input.required<number>();
  readonly lessonId = input.required<number>();
  /** Manager of the campaign: picks the teachers */
  readonly editable = input(false);

  readonly teachers = signal<LessonTeacher[] | null>(null);
  readonly coaches = signal<Coach[] | null>(null);
  readonly error = signal<string | null>(null);
  readonly saving = signal(false);
  /** User ids picked in the open list */
  readonly selected = signal<string[]>([]);

  /** The coaches, and the teachers who are not coaches anymore (kept until removed) */
  readonly options = computed<LessonTeacher[]>(() => {
    const coaches = (this.coaches() ?? []).map((coach) => ({
      user_id: coach.id,
      name: coachName(coach),
      email: coach.email,
    }));
    const others = (this.teachers() ?? []).filter(
      (teacher) => !coaches.some((coach) => coach.user_id === teacher.user_id),
    );
    return [...coaches, ...others].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
  });

  readonly names = computed(() =>
    (this.teachers() ?? []).map((teacher) => teacher.name || teacher.user_id).join(', '),
  );

  constructor() {
    effect(() => {
      const campaignId = this.campaignId();
      const lessonId = this.lessonId();
      untracked(() => this.load(campaignId, lessonId));
    });
    effect(() => {
      if (this.editable()) {
        untracked(() => this.loadCoaches());
      }
    });
  }

  /** Saves the teachers when the list closes, if they changed */
  onOpenedChange(opened: boolean): void {
    if (opened) {
      return;
    }
    const current = (this.teachers() ?? []).map((teacher) => teacher.user_id).sort();
    const selected = [...this.selected()].sort();
    if (current.join('\n') === selected.join('\n')) {
      return;
    }
    const teachers = this.options().filter((option) => selected.includes(option.user_id));
    this.saving.set(true);
    this.attendanceService.saveTeachers(this.campaignId(), this.lessonId(), teachers).subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.setTeachers(saved);
        this.snackBar.open(
          $localize`:@@membership.lesson.teachers.saved:Teachers saved`,
          undefined,
          { duration: 3000 },
        );
      },
      error: (error) => {
        this.saving.set(false);
        this.selected.set(current);
        this.error.set(apiErrorMessage(error));
      },
    });
  }

  private load(campaignId: number, lessonId: number): void {
    this.attendanceService.teachers(campaignId, lessonId).subscribe({
      next: (teachers) => this.setTeachers(teachers),
      error: (error) => {
        this.teachers.set([]);
        this.error.set(apiErrorMessage(error));
      },
    });
  }

  private loadCoaches(): void {
    this.userService.coaches().subscribe({
      next: (coaches) => this.coaches.set(coaches),
      error: (error) => {
        this.coaches.set([]);
        this.error.set(apiErrorMessage(error));
      },
    });
  }

  private setTeachers(teachers: LessonTeacher[]): void {
    this.error.set(null);
    this.teachers.set(teachers);
    this.selected.set(teachers.map((teacher) => teacher.user_id));
  }
}
