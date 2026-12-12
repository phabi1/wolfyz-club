import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import type { PageAction } from '../../../../../components/ui/page/action';
import { Page } from '../../../../../components/ui/page/page';
import { Badge } from '../../../../../components/ui/badge/badge';
import { membershipLessonDetails } from '../../../../../stores/membership/lessons/details';
import { formatDay } from '../../../../../utils/date';
import { RouterOutlet } from '@angular/router';
import { Datagrid } from '../../../../../components/ui/datagrid/datagrid';
import { DatagridColumn } from '../../../../../components/ui/datagrid/column';
import { AuthService } from '../../../../../services/auth.service';
import { ATTENDANCE_VIEW } from '../../../../../models/user/permission';
import { lastLessonDate } from '../../../../../utils/lesson';
import type { LessonTeacher } from '../../../../../models/membership/attendance';
import { teacherLabel } from '../../../../../utils/teacher';

@Component({
  selector: 'app-pages-membership-campaign-lessons-details',
  imports: [Page, Badge, RouterOutlet, Datagrid],
  providers: [membershipLessonDetails],
  templateUrl: './details.html',
  styleUrl: './details.css',
})
export class Details {
  readonly store = inject(membershipLessonDetails);
  readonly router = inject(Router);
  readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  readonly canEdit = this.authService.hasPermission('membership.campaign.edit');
  readonly canTakeAttendance = this.authService.hasPermission(...ATTENDANCE_VIEW);

  readonly pageActions: PageAction[] = [
    ...(!this.canTakeAttendance ? [] : [
      {
        label: $localize`:@@membership.attendance.take:Take attendance`,
        primary: true,
        handler: () => this.openAttendance(),
      },
    ]),
    ...(!this.canEdit ? [] : [
      {
        label: 'Edit',
        handler: () => {
          this.router.navigate(['edit'], { relativeTo: this.route });
        },
      },
    ]),
  ];

  /** The attendance register at the last date of the lesson */
  openAttendance(): void {
    const lesson = this.store.item();
    if (!lesson) {
      return;
    }
    this.router.navigate(
      ['/membership/campaign', this.route.snapshot.paramMap.get('campaignId'), 'attendance'],
      { queryParams: { date: lastLessonDate(lesson.day) } },
    );
  }

  participantColumns: DatagridColumn[] = [
    { header: 'First Name', data: 'member.firstname', mobile: 'title', name: 'firstname' },
    { header: 'Last Name', data: 'member.lastname', mobile: 'title', name: 'lastname' },
    { header: 'Age', data: 'age', mobile: 'aside', name: 'age', 'type': 'number' }
  ];

  formatDay(value: number | null | undefined): string {
    if (typeof value !== 'number') {
      return 'Non renseigne';
    }

    return formatDay(value);
  }

  formatTime(value: number | Date | null | undefined): string {
    if (!value) {
      return 'Non renseignee';
    }

    if (value instanceof Date) {
      value = value.getTime();
    }

    const timestamp = value < 1_000_000_000_000 ? value * 1000 : value;
    const parsed = new Date(timestamp);

    if (Number.isNaN(parsed.getTime())) {
      return 'Non renseignee';
    }

    return new Intl.DateTimeFormat('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(parsed);
  }

  /** The teachers take the attendance of the lesson: picked in the edition */
  teacherNames(teachers: LessonTeacher[]): string {
    return teachers.map(teacherLabel).join(', ');
  }

  participantsLabel(current?: number | null, max?: number | null): string {
    const count = typeof current === 'number' ? current : 0;
    const cap = typeof max === 'number' ? max : null;

    if (cap === null || cap <= 0) {
      return `${count}`;
    }

    return `${count}/${cap}`;
  }
}
