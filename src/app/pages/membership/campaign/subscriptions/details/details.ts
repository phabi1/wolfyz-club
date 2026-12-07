import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../../../services/auth.service';
import { Dispatcher } from '@ngrx/signals/events';
import { ContactsSection } from '../../../../../components/membership/subscription/details/info/contacts/contacts';
import { License } from '../../../../../components/membership/subscription/details/info/license/license';
import { MemberSection } from '../../../../../components/membership/subscription/details/info/member/member';
import { OverviewSection } from '../../../../../components/membership/subscription/details/info/overview/overview';
import { SessionsSection } from '../../../../../components/membership/subscription/details/info/sessions/sessions';
import { WheelsSection } from '../../../../../components/membership/subscription/details/info/wheels/wheels';
import { Page } from '../../../../../components/ui/page/page';
import type { Session } from '../../../../../models/membership/session';
import type { Subscription } from '../../../../../models/membership/subscription';
import {
  membershipSubscriptionDetails,
  membershipSubscriptionDetailsEvents,
} from '../../../../../stores/membership/subscriptions/details';

@Component({
  selector: 'app-pages-membership-campaign-subscriptions-details',
  imports: [Page, OverviewSection, SessionsSection, MemberSection, ContactsSection, License, WheelsSection],
  providers: [membershipSubscriptionDetails],
  templateUrl: './details.html',
  styleUrls: ['./details.css'],
})
export class Details {
  private readonly route = inject(ActivatedRoute);
  readonly store = inject(membershipSubscriptionDetails);
  readonly dispatcher = inject(Dispatcher);
  readonly canEdit = inject(AuthService).hasPermission('membership.subscription.edit');

  readonly isLicenseUpdating = computed(() => {
    return this.store.updating().includes('license');
  });
  readonly isMemberUpdating = computed(() => {
    return this.store.updating().includes('member');
  });
  readonly isContactsUpdating = computed(() => {
    return this.store.updating().includes('contacts');
  });
  readonly isSessionsUpdating = computed(() => {
    return this.store.updating().includes('sessions');
  });

  backLink = computed(() => {
    const campaignId = this.route.snapshot.paramMap.get('campaignId');
    if (!campaignId) {
      return '';
    }
    return '/membership/campaign/' + campaignId + '/subscriptions';
  });

  onMemberChange(member: any): void {
    const campaignId = this.store.campaignId();
    const id = this.store.id();
    if (!campaignId || !id) {
      return;
    }
    this.dispatcher.dispatch(
      membershipSubscriptionDetailsEvents.update({
        member,
      }),
    );
  }

  onLicenseChange(result: any): void {
    const campaignId = this.store.campaignId();
    const id = this.store.id();
    if (!campaignId || !id) {
      return;
    }
    const { disciplines, ...license } = result;
    this.dispatcher.dispatch(
      membershipSubscriptionDetailsEvents.update({
        license,
        disciplines,
      }),
    );
  }

  onContactsChange(contacts: Subscription['contacts']): void {
    const campaignId = this.store.campaignId();
    const id = this.store.id();
    if (!campaignId || !id) {
      return;
    }

    this.dispatcher.dispatch(
      membershipSubscriptionDetailsEvents.update({
        contacts,
      }),
    );
  }

  onSessionsChange(sessions: Pick<Session, 'id' | 'lesson_id'>[]): void {
    this.dispatcher.dispatch(
      membershipSubscriptionDetailsEvents.update({
        sessions,
      }),
    );
  }
}
