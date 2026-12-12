import { inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { mapResponse } from '@ngrx/operators';
import { signalStore, type, withHooks, withState } from '@ngrx/signals';
import {
  Dispatcher,
  eventGroup,
  Events,
  on,
  withEventHandlers,
  withReducer,
} from '@ngrx/signals/events';
import { combineLatest, map, of, switchMap } from 'rxjs';
import type { LessonTeacher } from '../../../models/membership/attendance';
import type { Lesson } from '../../../models/membership/lesson';
import { AttendanceService } from '../../../services/membership/attendance.service';
import { LessonService } from '../../../services/membership/lesson.service';
import { Subscription } from '../../../models/membership/subscription';
import { toDate } from '../../../utils/date';
import { campaignId$, campaignIdSnapshot } from '../../../utils/route';

type Participant = Subscription & { age: number };

type State = {
  campaignId: number | null;
  id: number | null;
  item: Lesson | null;
  loading: boolean;
  error: any | null;
  fetchingParticipants: boolean;
  participants: Participant[];
  /** The teachers of the lesson (null: loading or unavailable) */
  teachers: LessonTeacher[] | null;
};

const initialState: State = {
  campaignId: null,
  id: null,
  item: null,
  loading: false,
  error: null,
  fetchingParticipants: false,
  participants: [],
  teachers: null,
};

export const membershipLessonDetailsEvents = eventGroup({
  source: 'Membership Lesson Details',
  events: {
    init: type<{ campaignId: number }>(),
    load: type<{ id: number }>(),
    loadSuccess: type<{ item: Lesson }>(),
    loadFailure: type<{ error: any }>(),
    fetchParticipants: type<void>(),
    fetchParticipantsSuccess: type<{ participants: Participant[] }>(),
    fetchParticipantsFailure: type<{ error: any }>(),
    fetchTeachersSuccess: type<{ teachers: LessonTeacher[] }>(),
    fetchTeachersFailure: type<void>(),
  },
});

export const membershipLessonDetails = signalStore(
  withState(initialState),
  withReducer(
    on(membershipLessonDetailsEvents.init, ({ payload: { campaignId } }) => ({
      campaignId,
    })),
    on(membershipLessonDetailsEvents.load, ({ payload: { id } }) => ({
      loading: true,
      id,
      error: null,
    })),
    on(membershipLessonDetailsEvents.loadSuccess, ({ payload: { item } }) => ({
      loading: false,
      item,
    })),
    on(membershipLessonDetailsEvents.loadFailure, ({ payload: { error } }) => ({
      loading: false,
      error,
    })),
    on(membershipLessonDetailsEvents.fetchParticipants, () => ({
      fetchingParticipants: true,
      error: null,
    })),
    on(membershipLessonDetailsEvents.fetchParticipantsSuccess, ({ payload: { participants } }) => ({
      fetchingParticipants: false,
      participants,
    })),
    on(membershipLessonDetailsEvents.fetchParticipantsFailure, ({ payload: { error } }) => ({
      fetchingParticipants: false,
      error,
    })),
    on(membershipLessonDetailsEvents.fetchTeachersSuccess, ({ payload: { teachers } }) => ({ teachers })),
    on(membershipLessonDetailsEvents.fetchTeachersFailure, () => ({ teachers: null })),
  ),
  withEventHandlers((
    state,
    events = inject(Events),
    lessonService = inject(LessonService),
    attendanceService = inject(AttendanceService),
  ) => ({
    load$: events.on(membershipLessonDetailsEvents.load).pipe(
      switchMap(({ payload: { id } }) =>
        lessonService.item(state.campaignId() || 0, id).pipe(
          mapResponse({
            next: (item) => membershipLessonDetailsEvents.loadSuccess({ item }),
            error: (error) => membershipLessonDetailsEvents.loadFailure({ error }),
          }),
        ),
      ),
    ),
    loadSuccess$: events.on(membershipLessonDetailsEvents.loadSuccess).pipe(
      map(({ payload: { item } }) => {
        return membershipLessonDetailsEvents.fetchParticipants();
      }),
    ),
    // Again after an edit (load), the teachers being picked there
    fetchTeachers$: events.on(membershipLessonDetailsEvents.loadSuccess).pipe(
      switchMap(({ payload: { item } }) =>
        attendanceService.teachers(state.campaignId() || 0, item.id).pipe(
          mapResponse({
            next: (teachers) => membershipLessonDetailsEvents.fetchTeachersSuccess({ teachers }),
            error: () => membershipLessonDetailsEvents.fetchTeachersFailure(),
          }),
        ),
      ),
    ),
    fetchParticipants$: events.on(membershipLessonDetailsEvents.fetchParticipants).pipe(
      switchMap(() =>
        lessonService.participants(state.campaignId() || 0, state.id() || 0).pipe(
          mapResponse({
            next: (subscriptions) =>
              membershipLessonDetailsEvents.fetchParticipantsSuccess({ participants: subscriptions.map(s => {
                const birthdate = toDate(s.member.birthdate);
                return { ...s, age: birthdate ? Math.floor((Date.now() - birthdate.getTime()) / (1000 * 60 * 60 * 24 * 365.25)) : 0 };
              }),
            }),
            error: (error) => membershipLessonDetailsEvents.fetchParticipantsFailure({ error }),
          }),
        ),
      ),
    ),
  })),
  withHooks({
    onInit(store, dispatcher = inject(Dispatcher), route = inject(ActivatedRoute)) {
      dispatcher.dispatch(
        membershipLessonDetailsEvents.init({
          campaignId: campaignIdSnapshot(route),
        }),
      );

      const subscription = combineLatest([campaignId$(route), route.params]).subscribe(([, params]) => {
        dispatcher.dispatch(
          membershipLessonDetailsEvents.load({
            id: +(params['lessonId'] || 0),
          }),
        );
      });
      return () => subscription.unsubscribe();
    },
  }),
);
