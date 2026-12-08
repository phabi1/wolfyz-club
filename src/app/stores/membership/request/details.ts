import { inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { mapResponse } from '@ngrx/operators';
import { signalStore, type, withHooks, withState } from '@ngrx/signals';
import type { RequestPay } from '../../../models/membership/request-pay';
import {
  Dispatcher,
  eventGroup,
  Events,
  on,
  withEventHandlers,
  withReducer,
} from '@ngrx/signals/events';
import {
  combineLatest,
  distinctUntilChanged,
  forkJoin,
  map,
  merge,
  Observable,
  of,
  switchMap,
  tap,
} from 'rxjs';
import { RequestService } from '../../../services/membership/request.service';
import { RequestDetails } from '../../../models/membership/request-details';
import { MemberService } from '../../../services/membership/member.service';
import { Lesson } from '../../../models/membership/lesson';
import { LessonService } from '../../../services/membership/lesson.service';

type StatusChangeAction = 'approved' | 'rejected' | 'canceled' | 'paid';

type State = {
  campaignId: number | null;
  id: number | null;
  item: RequestDetails | null;
  history: any[];
  pay: RequestPay;
  discountAmount: number;
  calculating: boolean;
  sendingInvoiceEmail: boolean;
  invoiceEmailSent: boolean;
  initializing: boolean;
  loading: boolean;
  error: any | null;
  lessons: Lesson[];
};

const initialState: State = {
  campaignId: null,
  id: null,
  item: null,
  history: [],
  pay: { pricing_breakdown: [], total_amount: 0, currency: '' },
  discountAmount: 0,
  initializing: true,
  calculating: true,
  sendingInvoiceEmail: false,
  invoiceEmailSent: false,
  loading: false,
  error: null,
  lessons: [],
};

export const membershipRequestDetailsEvents = eventGroup({
  source: 'Membership Request Details',
  events: {
    init: type<{ campaignId: number }>(),
    initSuccess: type<{ lessons: Lesson[] }>(),
    initFailure: type<{ error: any }>(),
    load: type<{ id: number }>(),
    loadSuccess: type<{ item: RequestDetails; discountAmount: number; history: any[] }>(),
    loadFailure: type<{ error: any }>(),
    setStatusOfMember: type<{
      participantId: string;
      status: 'loading' | 'verified' | 'suggested' | 'anonymous';
      suggestions: any[];
    }>(),
    setDiscountAmount: type<{ discountAmount: number }>(),
    setDiscountAmountSuccess: type<void>(),
    setDiscountAmountFailure: type<{ error: any }>(),
    setPassSportStatus: type<{ participantIndex: number; status: 'validated' | 'refused' }>(),
    setPassSportStatusSuccess: type<{ participantIndex: number; status: 'validated' | 'refused' }>(),
    setPassSportStatusFailure: type<{ error: any }>(),
    changeStatus: type<{
      campaignId: number;
      id: number;
      status: StatusChangeAction;
      reason: string;
    }>(),
    calculatePay: type<{ campaignId: number; data: any; discountAmount?: number }>(),
    calculatePaySuccess: type<{
      pay: RequestPay;
    }>(),
    calculatePayFailure: type<{ error: any }>(),
    sendInvoiceEmail: type<{ campaignId: number; id: number }>(),
    sendInvoiceEmailSuccess: type<void>(),
    sendInvoiceEmailFailure: type<{ error: any }>(),
  },
});

export const membershipRequestDetails = signalStore(
  withState(initialState),
  withReducer(
    on(membershipRequestDetailsEvents.init, ({ payload: { campaignId } }) => ({
      campaignId,
      initializing: true,
      error: null,
    })),
    on(membershipRequestDetailsEvents.initSuccess, ({ payload: { lessons } }) => ({
      lessons,
      initializing: false,
      error: null,
    })),
    on(membershipRequestDetailsEvents.initFailure, ({ payload: { error } }) => ({
      initializing: false,
      error,
    })),
    on(membershipRequestDetailsEvents.load, ({ payload: { id } }) => ({
      loading: true,
      id,
      error: null,
    })),
    on(
      membershipRequestDetailsEvents.setStatusOfMember,
      ({ payload: { participantId, status, suggestions } }, state) => ({
        loading: false,
        item: state.item
          ? {
              ...state.item,
              data: {
                ...state.item.data,
                participants: state.item.data['participants'].map((participant: any) =>
                  participant.id === participantId
                    ? {
                        ...participant,
                        member: {
                          status,
                          suggestions,
                        },
                      }
                    : participant,
                ),
              },
            }
          : null,
      }),
    ),
    on(membershipRequestDetailsEvents.setDiscountAmount, ({ payload: { discountAmount } }) => ({
      discountAmount,
      invoiceEmailSent: false,
    })),
    on(membershipRequestDetailsEvents.setPassSportStatus, () => ({ error: null })),
    on(
      membershipRequestDetailsEvents.setPassSportStatusSuccess,
      ({ payload: { participantIndex, status } }, state) => ({
        invoiceEmailSent: false,
        item: state.item
          ? {
              ...state.item,
              data: {
                ...state.item.data,
                participants: state.item.data['participants'].map((participant: any, index: number) =>
                  index === participantIndex
                    ? { ...participant, pass_sport_status: status }
                    : participant,
                ),
              },
            }
          : null,
      }),
    ),
    on(membershipRequestDetailsEvents.setPassSportStatusFailure, ({ payload: { error } }) => ({
      error,
    })),
    on(membershipRequestDetailsEvents.changeStatus, () => ({ loading: true, error: null })),
    on(membershipRequestDetailsEvents.calculatePay, () => ({ calculating: true, error: null })),
    on(membershipRequestDetailsEvents.calculatePaySuccess, ({ payload: { pay } }) => ({
      calculating: false,
      pay,
    })),
    on(membershipRequestDetailsEvents.calculatePayFailure, ({ payload: { error } }) => ({
      calculating: false,
      error,
    })),
    on(membershipRequestDetailsEvents.sendInvoiceEmail, () => ({
      sendingInvoiceEmail: true,
      invoiceEmailSent: false,
      error: null,
    })),
    on(membershipRequestDetailsEvents.sendInvoiceEmailSuccess, () => ({
      sendingInvoiceEmail: false,
      invoiceEmailSent: true,
    })),
    on(membershipRequestDetailsEvents.sendInvoiceEmailFailure, ({ payload: { error } }) => ({
      sendingInvoiceEmail: false,
      invoiceEmailSent: false,
      error,
    })),
    on(
      membershipRequestDetailsEvents.loadSuccess,
      ({ payload: { item, discountAmount, history } }) => ({
        loading: false,
        item,
        discountAmount,
        history,
        invoiceEmailSent: false,
      }),
    ),
    on(membershipRequestDetailsEvents.loadFailure, ({ payload: { error } }) => ({
      loading: false,
      error,
    })),
  ),
  withEventHandlers(
    (
      state,
      events = inject(Events),
      requestService = inject(RequestService),
      memberService = inject(MemberService),
      lessonService = inject(LessonService),
    ) => {
      // Keep this helper local so both `load$` and `changeStatus$` refresh with identical logic.
      const refreshDetails = ({ campaignId, id }: { campaignId: number; id: number }) =>
        requestService.item(campaignId, +id).pipe(
          switchMap((request) =>
            requestService.history(campaignId, +id).pipe(
              map((history) => {
                const item = {
                  ...request,
                  data: {
                    ...request.data,
                    participants: (request.data['participants'] || []).map(
                      (participant: any, index: number) => ({
                        ...participant,
                        id: index.toString(),
                        member: {
                          status: 'loading',
                          suggestions: [],
                        },
                      }),
                    ),
                  },
                };
                return membershipRequestDetailsEvents.loadSuccess({
                  item: { ...item } as RequestDetails,
                  discountAmount: request.discount_amount || 0,
                  history,
                });
              }),
            ),
          ),
        );

      return {
        init$: events.on(membershipRequestDetailsEvents.init).pipe(
          switchMap(({ payload: { campaignId } }) =>
            lessonService
              .items(campaignId, {
                size: 200,
                fields: [
                  'id',
                  'title',
                  'day',
                  'lesson_start',
                  'lesson_end',
                  'participant_max',
                  'participant_nb',
                ],
              })
              .pipe(
                mapResponse({
                  next: (res) => membershipRequestDetailsEvents.initSuccess({ lessons: res.items }),
                  error: (error) => membershipRequestDetailsEvents.initFailure({ error }),
                }),
              ),
          ),
        ),
        load$: events.on(membershipRequestDetailsEvents.load).pipe(
          switchMap(({ payload: { id } }) =>
            refreshDetails({ campaignId: state.campaignId() || 0, id }).pipe(
              mapResponse({
                next: (event) => event,
                error: (error) => membershipRequestDetailsEvents.loadFailure({ error }),
              }),
            ),
          ),
        ),
        loadSuccess$: events.on(membershipRequestDetailsEvents.loadSuccess).pipe(
          switchMap(({ payload: { item } }) => {
            const verificateMembers = item.data.participants.map((participant: any) =>
              memberService
                .exists({
                  firstname: participant['firstname'],
                  lastname: participant['lastname'],
                  birthdate: participant['birthdate'],
                })
                .pipe(
                  map((result) => {
                    return {
                      participantId: participant['id'],
                      result,
                    };
                  }),
                ),
            );
            return merge(...verificateMembers).pipe(
              map((response) =>
                membershipRequestDetailsEvents.setStatusOfMember({
                  participantId: response.participantId,
                  status: response.result.exists
                    ? 'verified'
                    : response.result.suggestions.length > 0
                      ? 'suggested'
                      : 'anonymous',
                  suggestions: response.result.suggestions,
                }),
              ),
            );
          }),
        ),
        setDiscountAmount$: events.on(membershipRequestDetailsEvents.setDiscountAmount).pipe(
          switchMap(({ payload: { discountAmount } }) =>
            requestService
              .update(state.campaignId() || 0, state.id() || 0, {
                discount_amount: discountAmount,
              })
              .pipe(
                mapResponse({
                  next: () => membershipRequestDetailsEvents.setDiscountAmountSuccess(),
                  error: (error) =>
                    membershipRequestDetailsEvents.setDiscountAmountFailure({ error }),
                }),
              ),
          ),
        ),
        setPassSportStatus$: events.on(membershipRequestDetailsEvents.setPassSportStatus).pipe(
          switchMap(({ payload: { participantIndex, status } }) =>
            requestService
              .setPassSportStatus(state.campaignId() || 0, state.id() || 0, participantIndex, status)
              .pipe(
                mapResponse({
                  next: () =>
                    membershipRequestDetailsEvents.setPassSportStatusSuccess({
                      participantIndex,
                      status,
                    }),
                  error: (error) =>
                    membershipRequestDetailsEvents.setPassSportStatusFailure({ error }),
                }),
              ),
          ),
        ),
        refreshPay$: events
          .on(
            membershipRequestDetailsEvents.loadSuccess,
            membershipRequestDetailsEvents.setDiscountAmountSuccess,
            membershipRequestDetailsEvents.setPassSportStatusSuccess,
          )
          .pipe(
            map(() => {
              const campaignId = state.campaignId();
              const item = state.item();
              const discountAmount = state.discountAmount();
              if (campaignId == null || !item || !item.data) {
                return;
              }
              return membershipRequestDetailsEvents.calculatePay({
                campaignId,
                data: item.data,
                discountAmount,
              });
            }),
          ),
        calculatePay$: events.on(membershipRequestDetailsEvents.calculatePay).pipe(
          switchMap(({ payload: { campaignId, data, discountAmount } }) =>
            requestService.calculatePay(campaignId, data, discountAmount).pipe(
              mapResponse({
                next: (event) => membershipRequestDetailsEvents.calculatePaySuccess({ pay: event }),
                error: (error) => membershipRequestDetailsEvents.calculatePayFailure({ error }),
              }),
            ),
          ),
        ),
        changeStatus$: events.on(membershipRequestDetailsEvents.changeStatus).pipe(
          switchMap(({ payload: { campaignId, id, status, reason } }) => {
            let action$: Observable<any>;
            switch (true) {
              case status === 'approved':
                action$ = requestService.markAsApprove(campaignId, +id);
                break;
              case status === 'rejected':
                action$ = requestService.markAsReject(campaignId, +id, reason);
                break;
              case status === 'canceled':
                action$ = requestService.markAsCancel(campaignId, +id);
                break;
              default:
                action$ = requestService.markAsPaid(campaignId, +id);
            }

            return action$.pipe(
              switchMap(() => refreshDetails({ campaignId, id })),
              mapResponse({
                next: (event) => event,
                error: (error) => membershipRequestDetailsEvents.loadFailure({ error }),
              }),
            );
          }),
        ),
        sendInvoiceEmail$: events.on(membershipRequestDetailsEvents.sendInvoiceEmail).pipe(
          switchMap(({ payload: { campaignId, id } }) =>
            requestService.sendInvoiceEmail(campaignId, +id).pipe(
              mapResponse({
                next: () => membershipRequestDetailsEvents.sendInvoiceEmailSuccess(),
                error: (error) => membershipRequestDetailsEvents.sendInvoiceEmailFailure({ error }),
              }),
            ),
          ),
        ),
      };
    },
  ),
  withHooks({
    onInit(store, dispatcher = inject(Dispatcher), route = inject(ActivatedRoute)) {
      console.log(route.snapshot.params);
      const subscription = combineLatest([
        route.params.pipe(
          map((params) => params['campaignId']),
          distinctUntilChanged(),
        ),
        route.params.pipe(
          map((params) => params['requestId']),
          distinctUntilChanged(),
        ),
      ]).subscribe(([campaignId, requestId]) => {
        dispatcher.dispatch(membershipRequestDetailsEvents.init({ campaignId }));
        dispatcher.dispatch(
          membershipRequestDetailsEvents.load({
            id: requestId,
          }),
        );
      });
      return () => subscription.unsubscribe();
    },
  }),
);
