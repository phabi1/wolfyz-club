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
import { combineLatest, forkJoin, map, switchMap } from 'rxjs';
import type { ParticipantField } from '../../../models/event/participant-field';
import { ParticipantFieldService } from '../../../services/event/participant-field.service';
import { ParticipantService } from '../../../services/event/participant.service';

export type EventParticipant = {
  id: number;
  firstname?: string;
  lastname?: string;
  fields?: Record<string, unknown>;
  ticket?: {
    id?: number;
    title?: string;
  };
  checkout?: {
    id?: number;
    status?: string;
    amount?: number;
    created_at?: string;
    seller_firstname?: string | null;
    seller_lastname?: string | null;
    seller_email?: string | null;
    seller_phone?: string | null;
    /** payment_method: chosen at registration (events with payment methods). */
    meta?: { payment_method?: { id: string; type: string; title: string } } | null;
  };
  /** Who registered and paid: the seller of the checkout. */
  payer?: {
    firstname?: string | null;
    lastname?: string | null;
    email?: string | null;
    phone?: string | null;
  };
};

/** The API gives the payer as the seller of the checkout. */
export function toEventParticipant(data: EventParticipant): EventParticipant {
  const checkout = data.checkout;
  return {
    ...data,
    payer: checkout
      ? {
          firstname: checkout.seller_firstname ?? null,
          lastname: checkout.seller_lastname ?? null,
          email: checkout.seller_email ?? null,
          phone: checkout.seller_phone ?? null,
        }
      : undefined,
  };
}

type State = {
  loading: boolean;
  item: EventParticipant | null;
  fields: ParticipantField[];
  error: unknown;
};

export const eventEventInfoEvents = eventGroup({
  source: 'Event Events Info',
  events: {
    load: type<{ eventId: number; participantId: number }>(),
    loadSuccess: type<{ item: EventParticipant; fields: ParticipantField[] }>(),
    loadFailure: type<{ error: unknown }>(),
  },
});

export const eventEventInfoStore = signalStore(
  withState<State>({
    loading: false,
    item: null,
    fields: [],
    error: null,
  }),
  withReducer(
    on(eventEventInfoEvents.load, () => ({
      loading: true,
      error: null,
    })),
    on(eventEventInfoEvents.loadSuccess, ({ payload: { item, fields } }) => ({
      loading: false,
      item,
      fields,
    })),
    on(eventEventInfoEvents.loadFailure, ({ payload: { error } }) => ({
      loading: false,
      error,
    })),
  ),
  withEventHandlers(
    (
      _,
      events = inject(Events),
      participantService = inject(ParticipantService),
      participantFieldService = inject(ParticipantFieldService),
    ) => ({
      load$: events.on(eventEventInfoEvents.load).pipe(
        switchMap(({ payload: { eventId, participantId } }) =>
          forkJoin({
            item: participantService.item(eventId, participantId),
            fieldsResponse: participantFieldService.items(eventId, { size: 200 }),
          }).pipe(
            mapResponse({
              next: ({ item, fieldsResponse }) =>
                eventEventInfoEvents.loadSuccess({
                  item: toEventParticipant(item as EventParticipant),
                  fields: fieldsResponse.items,
                }),
              error: (error) => eventEventInfoEvents.loadFailure({ error }),
            }),
          ),
        ),
      ),
    }),
  ),
  withHooks({
    onInit(_, dispatcher = inject(Dispatcher), route = inject(ActivatedRoute)) {
      const subscription = combineLatest([
        route.parent
          ? route.parent.params.pipe(map((params) => Number(params['eventId'])))
          : route.params.pipe(map((params) => Number(params['eventId']))),
        route.params.pipe(map((params) => Number(params['participantId']))),
      ]).subscribe(([eventId, participantId]) => {
        if (!Number.isNaN(eventId) && !Number.isNaN(participantId)) {
          dispatcher.dispatch(eventEventInfoEvents.load({ eventId, participantId }));
        }
      });

      return () => subscription.unsubscribe();
    },
  }),
);
