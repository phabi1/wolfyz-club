import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EditableDashboard } from '../../../../components/dashboard/editable-dashboard/editable-dashboard';
import {
  DASHBOARD_SOURCE_PARAMS,
  provideDashboardWidgets,
} from '../../../../components/ui/dashboard/widget-registry';
import { campaignIdSnapshot } from '../../../../utils/route';

/**
 * Dashboard of a membership campaign: its layout comes from the API (dashboard
 * "membership-campaign", the same for every campaign), the widgets read the
 * campaign of the route (the sources get it as campaign_id). The labels are
 * those of the presets. It is also the home page of the club (current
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
    {
      provide: DASHBOARD_SOURCE_PARAMS,
      useFactory: () => ({ campaign_id: campaignIdSnapshot(inject(ActivatedRoute)) }),
    },
  ],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css'],
})
export class CampaignDashboard {
  readonly labels: Record<string, string> = {
    welcome: $localize`:@@dashboard.widget.welcome:Welcome`,
    'bank-amount': $localize`:@@dashboard.widget.bankAmount:Bank amount`,
    'total-requests': $localize`:@@membership.campaign.dashboard.widget.totalRequests:Total requests`,
    'total-requests-pending': $localize`:@@membership.campaign.dashboard.widget.totalRequestsPending:Pending requests`,
    'total-requests-approved': $localize`:@@membership.campaign.dashboard.widget.totalRequestsApproved:Approved requests`,
    'total-requests-rejected': $localize`:@@membership.campaign.dashboard.widget.totalRequestsRejected:Rejected requests`,
    'total-requests-paid': $localize`:@@membership.campaign.dashboard.widget.totalRequestsPaid:Paid requests`,
    'total-requests-cancelled': $localize`:@@membership.campaign.dashboard.widget.totalRequestsCancelled:Cancelled requests`,
    'latest-requests': $localize`:@@membership.campaign.dashboard.widget.latestRequests:Latest requests`,
    'total-subscriptions': $localize`:@@membership.campaign.dashboard.widget.totalSubscriptions:Total members`,
    'total-lessons': $localize`:@@membership.campaign.dashboard.widget.totalLessons:Total lessons`,
    'total-periods': $localize`:@@membership.campaign.dashboard.widget.totalPeriods:Total periods`,
    'lesson-completude': $localize`:@@membership.campaign.dashboard.widget.lessonCompletude:Lesson fill rate`,
    'print-period': $localize`:@@membership.campaign.dashboard.widget.printPeriod:Print a period`,
    'gender-distribution': $localize`:@@membership.campaign.dashboard.widget.genderDistribution:Gender distribution`,
    'age-distribution': $localize`:@@membership.campaign.dashboard.widget.ageDistribution:Age distribution`,
    'cta-requests': $localize`:@@membership.campaign.dashboard.widget.ctaRequests:Link: requests`,
    'cta-subscriptions': $localize`:@@membership.campaign.dashboard.widget.ctaSubscriptions:Link: members`,
    'cta-attendance': $localize`:@@membership.campaign.dashboard.widget.ctaAttendance:Link: attendance`,
    weather: $localize`:@@dashboard.widget.weather:Weather`,
    'cta-website': $localize`:@@membership.campaign.dashboard.widget.ctaWebsite:Link: club website`,
  };
}
