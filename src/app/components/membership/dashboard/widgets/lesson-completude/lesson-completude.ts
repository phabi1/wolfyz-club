import { Component, effect, inject, input, signal } from '@angular/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { DashboardService } from '../../../../../services/dashboard/dashboard.service';
import { formatDay, formatTime, toDate } from '../../../../../utils/date';
import { DASHBOARD_SOURCE_PARAMS } from '../../../../ui/dashboard/widget-registry';
import { List } from '../../../../ui/dashboard/widgets/list/list';
import { ListItem } from '../../../../ui/dashboard/widgets/list/item';

/** A lesson as the source (lessons-completude) sends it, Monday first */
type SourceLesson = {
  id: number;
  /** 0 = Sunday */
  day: number;
  /** Timestamps in seconds */
  lesson_start: number | null;
  lesson_end: number | null;
  participant_max: number;
  participant_nb: number;
};

export type LessonCompletudeItem = {
  id: number;
  title: string;
  participant_max: number;
  participant_nb: number;
};

/** Participants of each lesson of the campaign against its maximum */
@Component({
  selector: 'app-lesson-completude',
  imports: [List, ListItem, MatProgressBarModule],
  templateUrl: './lesson-completude.html',
  styleUrls: ['./lesson-completude.css'],
})
export class LessonCompletude {
  private readonly dashboardService = inject(DashboardService);
  private readonly params = inject(DASHBOARD_SOURCE_PARAMS);

  /** Source of the preset (lessons-completude) */
  readonly source = input.required<string>();

  lessons = signal<LessonCompletudeItem[]>([]);

  constructor() {
    effect((onCleanup) => {
      const subscription = this.dashboardService
        .source<{ lessons: SourceLesson[] }>(this.source(), this.params)
        .subscribe({
          next: ({ data }) => this.lessons.set(data.lessons.map(toItem)),
          error: () => this.lessons.set([]),
        });
      onCleanup(() => subscription.unsubscribe());
    });
  }
}

/** Same title as the lessons of the club: "Lundi 18:00 - 19:00" */
function toItem(lesson: SourceLesson): LessonCompletudeItem {
  const time = (value: number | null) => (value ? formatTime(toDate(value)) : '');
  return {
    id: lesson.id,
    title: `${formatDay(lesson.day)} ${time(lesson.lesson_start)} - ${time(lesson.lesson_end)}`,
    participant_max: lesson.participant_max,
    participant_nb: lesson.participant_nb,
  };
}
