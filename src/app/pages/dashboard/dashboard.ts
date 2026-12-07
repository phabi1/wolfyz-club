import { Component } from '@angular/core';
import { EditableDashboard } from '../../components/dashboard/editable-dashboard/editable-dashboard';
import { provideDashboardWidgets } from '../../components/ui/dashboard/widget-registry';

/** Home dashboard: its layout comes from the API (dashboard "home"). */
@Component({
  selector: 'app-pages-dashboard',
  imports: [EditableDashboard],
  providers: [
    provideDashboardWidgets({
      welcome: () =>
        import('../../components/dashboard/widgets/welcome/welcome').then((m) => m.Welcome),
      'current-campaign': () =>
        import('../../components/dashboard/widgets/current-campaign/current-campaign').then(
          (m) => m.CurrentCampaign,
        ),
      'bank-amount': () =>
        import('../../components/dashboard/widgets/bank-amount/bank-amount').then(
          (m) => m.BankAmount,
        ),
    }),
  ],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css'],
})
export class RootDashboard {
  readonly labels: Record<string, string> = {
    welcome: $localize`:@@dashboard.widget.welcome:Welcome`,
    'current-campaign': $localize`:@@dashboard.widget.currentCampaign:Current campaign`,
    'bank-amount': $localize`:@@dashboard.widget.bankAmount:Bank amount`,
  };
}
