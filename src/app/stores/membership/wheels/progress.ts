import { computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { mapResponse } from '@ngrx/operators';
import { signalStore, type, withComputed, withHooks, withState } from '@ngrx/signals';
import {
  Dispatcher,
  eventGroup,
  Events,
  on,
  withEventHandlers,
  withReducer,
} from '@ngrx/signals/events';
import { catchError, concatMap, filter, forkJoin, map, mergeMap, of, switchMap } from 'rxjs';
import type { Campaign } from '../../../models/membership/campaign';
import type { Wheel } from '../../../models/membership/wheel';
import type {
  WheelProgressAssignment,
  WheelProgressMember,
} from '../../../models/membership/wheel-progress';
import { CampaignService } from '../../../services/membership/campaign.service';
import { WheelAssignmentService } from '../../../services/membership/wheel-assignment.service';
import { WheelService } from '../../../services/membership/wheel.service';
import { toTimestamp } from '../../../utils/date';
import { currentWheels, nextWheels, wheelOrder } from '../../../utils/membership/wheels';
import { campaignId$ } from '../../../utils/route';

/** A current wheel of a member, with the assignment that gave it */
export type WheelProgressCurrent = {
  wheel: Wheel;
  assignment: WheelProgressAssignment;
  /** Obtained during the campaign: can be cancelled */
  undoable: boolean;
};

export type WheelProgressRow = {
  member: WheelProgressMember;
  current: WheelProgressCurrent[];
};

export type WheelProgressGroup = {
  /** The next wheel of the members, null for the ones at the end of the path */
  wheel: Wheel | null;
  rows: WheelProgressRow[];
};

type State = {
  campaignId: number | null;
  campaign: Campaign | null;
  wheels: Wheel[];
  members: WheelProgressMember[];
  /** Wheel to give, by member id: one per member and per save */
  selection: Record<number, number>;
  date: Date;
  search: string;
  loading: boolean;
  saving: boolean;
  /** Ids of the assignments being cancelled */
  undoing: number[];
  error: any | null;
};

const initialState: State = {
  campaignId: null,
  campaign: null,
  wheels: [],
  members: [],
  selection: {},
  date: new Date(),
  search: '',
  loading: false,
  saving: false,
  undoing: [],
  error: null,
};

export const membershipWheelProgressEvents = eventGroup({
  source: 'Membership Wheel Progress',
  events: {
    load: type<{ campaignId: number }>(),
    loadSuccess: type<{
      wheels: Wheel[];
      members: WheelProgressMember[];
      campaign: Campaign | null;
    }>(),
    loadFailure: type<{ error: any }>(),
    toggle: type<{ memberId: number; wheelId: number }>(),
    selectAll: type<{ wheelId: number; memberIds: number[] }>(),
    unselectAll: type<{ wheelId: number }>(),
    setDate: type<{ date: Date }>(),
    setSearch: type<{ search: string }>(),
    save: type<void>(),
    saveSuccess: type<{ assignments: (WheelProgressAssignment & { member_id: number })[] }>(),
    saveFailure: type<{ error: any }>(),
    undo: type<{ memberId: number; assignmentId: number }>(),
    undoSuccess: type<{ memberId: number; assignmentId: number }>(),
    undoFailure: type<{ assignmentId: number; error: any }>(),
  },
});

/** Lower case and without accents, to search the names */
function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** A day at noon: the API keeps the same day whatever its time zone */
function dayTimestamp(date: Date): number {
  return toTimestamp(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12));
}

export const membershipWheelProgress = signalStore(
  withState(initialState),
  withComputed((store) => {
    const startTimestamp = computed(() => {
      const start = store.campaign()?.start_date;
      return start ? toTimestamp(start) : null;
    });

    const rows = computed(() => {
      const wheels = store.wheels();
      const start = startTimestamp();
      return store.members().map((member) => {
        const assignedIds = member.assignments.map((assignment) => assignment.wheel_id);
        const current = currentWheels(assignedIds, wheels).map((wheel) => {
          const assignment = member.assignments.find((a) => a.wheel_id === wheel.id)!;
          return {
            wheel,
            assignment,
            undoable:
              start !== null && assignment.assigned_at !== null && assignment.assigned_at >= start,
          };
        });
        const row: WheelProgressRow = { member, current };
        return { row, next: nextWheels(assignedIds, wheels) };
      });
    });

    const groups = computed<WheelProgressGroup[]>(() => {
      const search = normalize(store.search().trim());
      const visible = rows().filter(({ row: { member } }) => {
        if (!search) {
          return true;
        }
        return (
          normalize(`${member.firstname} ${member.lastname}`).includes(search) ||
          normalize(`${member.lastname} ${member.firstname}`).includes(search)
        );
      });
      const groups: WheelProgressGroup[] = wheelOrder(store.wheels()).map((wheel) => ({
        wheel,
        rows: visible
          .filter(({ next }) => next.some((w) => w.id === wheel.id))
          .map(({ row }) => row),
      }));
      groups.push({
        wheel: null,
        rows: visible.filter(({ next }) => !next.length).map(({ row }) => row),
      });
      return groups.filter((group) => group.rows.length);
    });

    return {
      groups,
      selectedCount: computed(() => Object.keys(store.selection()).length),
    };
  }),
  withReducer(
    on(membershipWheelProgressEvents.load, ({ payload: { campaignId } }) => ({
      campaignId,
      loading: true,
    })),
    on(
      membershipWheelProgressEvents.loadSuccess,
      ({ payload: { wheels, members, campaign } }) => ({
        wheels,
        members,
        campaign,
        selection: {},
        loading: false,
      }),
    ),
    on(membershipWheelProgressEvents.loadFailure, ({ payload: { error } }) => ({
      loading: false,
      error,
    })),
    on(membershipWheelProgressEvents.toggle, ({ payload: { memberId, wheelId } }, state) => {
      const selection = { ...state.selection };
      if (selection[memberId] === wheelId) {
        delete selection[memberId];
      } else {
        selection[memberId] = wheelId;
      }
      return { selection };
    }),
    on(membershipWheelProgressEvents.selectAll, ({ payload: { wheelId, memberIds } }, state) => {
      const selection = { ...state.selection };
      for (const memberId of memberIds) {
        // A member already selected for another wheel (other branch) keeps it
        selection[memberId] ??= wheelId;
      }
      return { selection };
    }),
    on(membershipWheelProgressEvents.unselectAll, ({ payload: { wheelId } }, state) => ({
      selection: Object.fromEntries(
        Object.entries(state.selection).filter(([, id]) => id !== wheelId),
      ) as Record<number, number>,
    })),
    on(membershipWheelProgressEvents.setDate, ({ payload: { date } }) => ({ date })),
    on(membershipWheelProgressEvents.setSearch, ({ payload: { search } }) => ({ search })),
    on(membershipWheelProgressEvents.save, () => ({ saving: true, error: null })),
    on(membershipWheelProgressEvents.saveSuccess, ({ payload: { assignments } }, state) => ({
      saving: false,
      selection: {},
      members: state.members.map((member) => {
        const added = assignments
          .filter((assignment) => assignment.member_id === member.member_id)
          .map(({ id, wheel_id, assigned_at }) => ({ id, wheel_id, assigned_at }));
        return added.length ? { ...member, assignments: [...member.assignments, ...added] } : member;
      }),
    })),
    on(membershipWheelProgressEvents.saveFailure, ({ payload: { error } }) => ({
      saving: false,
      error,
    })),
    on(membershipWheelProgressEvents.undo, ({ payload: { assignmentId } }, state) => ({
      undoing: [...state.undoing, assignmentId],
      error: null,
    })),
    on(
      membershipWheelProgressEvents.undoSuccess,
      ({ payload: { memberId, assignmentId } }, state) => ({
        undoing: state.undoing.filter((id) => id !== assignmentId),
        members: state.members.map((member) =>
          member.member_id === memberId
            ? { ...member, assignments: member.assignments.filter((a) => a.id !== assignmentId) }
            : member,
        ),
      }),
    ),
    on(
      membershipWheelProgressEvents.undoFailure,
      ({ payload: { assignmentId, error } }, state) => ({
        undoing: state.undoing.filter((id) => id !== assignmentId),
        error,
      }),
    ),
  ),
  withEventHandlers(
    (
      store,
      events = inject(Events),
      campaignService = inject(CampaignService),
      wheelService = inject(WheelService),
      wheelAssignmentService = inject(WheelAssignmentService),
    ) => ({
      load$: events.on(membershipWheelProgressEvents.load).pipe(
        switchMap(({ payload: { campaignId } }) =>
          forkJoin({
            wheels: wheelService.items(),
            progress: campaignService.wheelProgress(campaignId),
            // Only used for its start date (wheels that can be cancelled)
            campaign: campaignService.item(String(campaignId)).pipe(catchError(() => of(null))),
          }).pipe(
            mapResponse({
              next: ({ wheels, progress, campaign }) =>
                membershipWheelProgressEvents.loadSuccess({
                  wheels: wheels.items,
                  members: progress.items,
                  campaign,
                }),
              error: (error) => membershipWheelProgressEvents.loadFailure({ error }),
            }),
          ),
        ),
      ),
      save$: events.on(membershipWheelProgressEvents.save).pipe(
        concatMap(() => {
          const assignedAt = dayTimestamp(store.date());
          const items = Object.entries(store.selection()).map(([memberId, wheelId]) => ({
            member_id: Number(memberId),
            wheel_id: wheelId,
            assigned_at: assignedAt,
          }));
          return wheelAssignmentService.bulkCreate(items).pipe(
            mapResponse({
              next: (assignments) => membershipWheelProgressEvents.saveSuccess({ assignments }),
              error: (error) => membershipWheelProgressEvents.saveFailure({ error }),
            }),
          );
        }),
      ),
      // The API saves the wheels one after the other: after a failure some
      // of them may be saved, the page is reloaded to show them
      reloadAfterSaveFailure$: events.on(membershipWheelProgressEvents.saveFailure).pipe(
        map(() => store.campaignId()),
        filter((campaignId): campaignId is number => !!campaignId),
        map((campaignId) => membershipWheelProgressEvents.load({ campaignId })),
      ),
      undo$: events.on(membershipWheelProgressEvents.undo).pipe(
        mergeMap(({ payload: { memberId, assignmentId } }) =>
          wheelAssignmentService.delete(assignmentId).pipe(
            mapResponse({
              next: () => membershipWheelProgressEvents.undoSuccess({ memberId, assignmentId }),
              error: (error) => membershipWheelProgressEvents.undoFailure({ assignmentId, error }),
            }),
          ),
        ),
      ),
    }),
  ),
  withHooks({
    onInit(store, dispatcher = inject(Dispatcher), route = inject(ActivatedRoute)) {
      const subscription = campaignId$(route).subscribe((campaignId) => {
        dispatcher.dispatch(membershipWheelProgressEvents.load({ campaignId }));
      });
      return () => subscription.unsubscribe();
    },
  }),
);
