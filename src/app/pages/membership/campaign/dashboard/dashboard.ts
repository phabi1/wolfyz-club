import { Component } from '@angular/core';
import { EditableDashboard } from '../../../../components/dashboard/editable-dashboard/editable-dashboard';
import { provideDashboardWidgets } from '../../../../components/ui/dashboard/widget-registry';

/**
 * Dashboard of a membership campaign: its layout comes from the API (dashboard
 * "membership-campaign", the same for every campaign), the widgets read the
 * campaign of the route. It is also the home page of the club (current
 * campaign, see homeGuard).
 */
@Component({
  selector: 'app-pages-membership-campaign-dashboard',
  imports: [EditableDashboard],
  providers: [
    provideDashboardWidgets({
      welcome: () =>
        import('../../../../components/dashboard/widgets/welcome/welcome').then((m) => m.Welcome),
      'bank-amount': () =>
        import('../../../../components/dashboard/widgets/bank-amount/bank-amount').then(
          (m) => m.BankAmount,
        ),
      'total-requests': () =>
        import('../../../../components/membership/dashboard/widgets/total-requests/total-requests').then(
          (m) => m.TotalRequests,
        ),
      'total-request-status': () =>
        import('../../../../components/membership/dashboard/widgets/total-request-status/total-request-status').then(
          (m) => m.TotalRequestStatus,
        ),
      'total-subscriptions': () =>
        import('../../../../components/membership/dashboard/widgets/total-subscriptions/total-subscriptions').then(
          (m) => m.TotalSubscriptions,
        ),
      'total-lessons': () =>
        import('../../../../components/membership/dashboard/widgets/total-lesson/total-lesson').then(
          (m) => m.TotalLesson,
        ),
      'total-periods': () =>
        import('../../../../components/membership/dashboard/widgets/total-periods/total-periods').then(
          (m) => m.TotalPeriods,
        ),
      'lesson-completude': () =>
        import('../../../../components/membership/dashboard/widgets/lesson-completude/lesson-completude').then(
          (m) => m.LessonCompletude,
        ),
      'print-period': () =>
        import('../../../../components/membership/dashboard/widgets/print-period/print-period').then(
          (m) => m.PrintPeriod,
        ),
      'latest-requests': () =>
        import('../../../../components/membership/dashboard/widgets/last-requests/last-requests').then(
          (m) => m.LastRequests,
        ),
      'gender-distribution': () =>
        import('../../../../components/membership/dashboard/widgets/gender-distribution/gender-distribution').then(
          (m) => m.GenderDistribution,
        ),
      'age-distribution': () =>
        import('../../../../components/membership/dashboard/widgets/age-distribution/age-distribution').then(
          (m) => m.AgeDistribution,
        ),
    }),
  ],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css'],
})
export class CampaignDashboard {
  readonly labels: Record<string, string> = {
    welcome: $localize`:@@dashboard.widget.welcome:Welcome`,
    'bank-amount': $localize`:@@dashboard.widget.bankAmount:Bank amount`,
    'total-requests': $localize`:@@membership.campaign.dashboard.widget.totalRequests:Total requests`,
    'total-request-status': $localize`:@@membership.campaign.dashboard.widget.totalRequestStatus:Requests by status`,
    'latest-requests': $localize`:@@membership.campaign.dashboard.widget.latestRequests:Latest requests`,
    'total-subscriptions': $localize`:@@membership.campaign.dashboard.widget.totalSubscriptions:Total members`,
    'total-lessons': $localize`:@@membership.campaign.dashboard.widget.totalLessons:Total lessons`,
    'total-periods': $localize`:@@membership.campaign.dashboard.widget.totalPeriods:Total periods`,
    'lesson-completude': $localize`:@@membership.campaign.dashboard.widget.lessonCompletude:Lesson fill rate`,
    'print-period': $localize`:@@membership.campaign.dashboard.widget.printPeriod:Print a period`,
    'gender-distribution': $localize`:@@membership.campaign.dashboard.widget.genderDistribution:Gender distribution`,
    'age-distribution': $localize`:@@membership.campaign.dashboard.widget.ageDistribution:Age distribution`,
  };
}
