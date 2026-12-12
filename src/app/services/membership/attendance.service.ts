import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, type Observable } from 'rxjs';
import type { LessonAttendance, LessonOccurrence, LessonTeacher } from '../../models/membership/attendance';
import { toDate } from '../../utils/date';
import { ConfigService } from '../config.service';

/** Attendance register of the lessons */
@Injectable({
  providedIn: 'root',
})
export class AttendanceService {
  private readonly httpClient = inject(HttpClient);
  private readonly endpoint: string = inject(ConfigService).get('api.endpoint');

  /** The attendance sheet of a lesson at a date (YYYY-MM-DD) */
  get(campaignId: number, lessonId: number, date: string): Observable<LessonAttendance> {
    return this.httpClient
      .get<LessonAttendance>(this.url(campaignId, lessonId, 'attendance'), { params: { date } })
      .pipe(map((sheet) => this.unserialize(sheet)));
  }

  /** Takes the attendance: creates the occurrence of the lesson the first time */
  save(
    campaignId: number,
    lessonId: number,
    data: { date: string; comment: string | null; presences: Record<number, boolean> },
  ): Observable<LessonAttendance> {
    return this.httpClient
      .put<LessonAttendance>(this.url(campaignId, lessonId, 'attendance'), {
        date: data.date,
        comment: data.comment,
        attendances: Object.entries(data.presences).map(([memberId, present]) => ({
          member_id: +memberId,
          present,
        })),
      })
      .pipe(map((sheet) => this.unserialize(sheet)));
  }

  /** The history of a lesson: its occurrences, latest first */
  occurrences(campaignId: number, lessonId: number): Observable<LessonOccurrence[]> {
    return this.httpClient
      .get<{ items: LessonOccurrence[]; total: number }>(this.url(campaignId, lessonId, 'occurrences'))
      .pipe(map((response) => response.items.map((item) => ({ ...item, date: toDate(item.date) }))));
  }

  /** The teachers of a lesson */
  teachers(campaignId: number, lessonId: number): Observable<LessonTeacher[]> {
    return this.httpClient
      .get<{ items: LessonTeacher[] }>(this.url(campaignId, lessonId, 'teachers'))
      .pipe(map((response) => response.items));
  }

  /** Replaces the teachers of a lesson ("membership.campaign.edit") */
  saveTeachers(campaignId: number, lessonId: number, teachers: LessonTeacher[]): Observable<LessonTeacher[]> {
    return this.httpClient
      .put<{ items: LessonTeacher[] }>(this.url(campaignId, lessonId, 'teachers'), {
        teachers: teachers.map(({ user_id, name, email }) => ({ user_id, name, email: email ?? null })),
      })
      .pipe(map((response) => response.items));
  }

  private url(campaignId: number, lessonId: number, resource: string): string {
    return `${this.endpoint}/membership/campaigns/${campaignId}/lessons/${lessonId}/${resource}`;
  }

  private unserialize(sheet: LessonAttendance): LessonAttendance {
    return {
      ...sheet,
      lesson: {
        ...sheet.lesson,
        lesson_start: toDate(sheet.lesson.lesson_start),
        lesson_end: toDate(sheet.lesson.lesson_end),
      },
    };
  }
}
