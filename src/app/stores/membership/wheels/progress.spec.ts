import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Dispatcher } from '@ngrx/signals/events';
import { of } from 'rxjs';
import type { Wheel } from '../../../models/membership/wheel';
import { CampaignService } from '../../../services/membership/campaign.service';
import { WheelAssignmentService } from '../../../services/membership/wheel-assignment.service';
import { WheelService } from '../../../services/membership/wheel.service';
import { membershipWheelProgress, membershipWheelProgressEvents } from './progress';

const wheels: Wheel[] = [
  { id: 1, title: 'Jaune', color: '#FFFF00', parent_id: null },
  { id: 2, title: 'Verte', color: '#00FF00', parent_id: 1 },
];

describe('membershipWheelProgress', () => {
  function setup() {
    const bulkCreate = vi.fn().mockReturnValue(
      // As the API answers: the created assignments with their relations
      of([
        {
          id: 22,
          member_id: 773,
          wheel_id: 1,
          assigned_at: 1797379200,
          member: { id: 773, firstname: 'Alice', lastname: 'Martin' },
          wheel: { id: 1, title: 'Jaune', color: '#FFFF00', parent_id: 0 },
        },
      ]),
    );
    // Before the save, then as the API stored it
    const wheelProgress = vi
      .fn()
      .mockReturnValueOnce(
        of({ items: [{ member_id: 773, firstname: 'Alice', lastname: 'Martin', assignments: [] }] }),
      )
      .mockReturnValue(
        of({
          items: [
            {
              member_id: 773,
              firstname: 'Alice',
              lastname: 'Martin',
              assignments: [{ id: 22, wheel_id: 1, assigned_at: 1797379200 }],
            },
          ],
        }),
      );
    TestBed.configureTestingModule({
      providers: [
        membershipWheelProgress,
        {
          provide: ActivatedRoute,
          useValue: { params: of({ campaignId: '2' }), snapshot: { params: { campaignId: '2' } } },
        },
        { provide: WheelService, useValue: { items: () => of({ items: wheels, total: 2 }) } },
        {
          provide: CampaignService,
          useValue: {
            wheelProgress,
            item: () => of({ id: 2, start_date: new Date(2026, 8, 1) }),
          },
        },
        { provide: WheelAssignmentService, useValue: { bulkCreate, delete: vi.fn() } },
      ],
    });
    const store = TestBed.inject(membershipWheelProgress);
    const dispatcher = TestBed.inject(Dispatcher);
    TestBed.tick();
    return { store, dispatcher, bulkCreate, wheelProgress };
  }

  const groupOf = (store: ReturnType<typeof setup>['store'], memberId: number) =>
    store.groups().find((group) => group.rows.some((row) => row.member.member_id === memberId))
      ?.wheel?.title;

  it('moves a member to the group of the next wheel once saved', () => {
    const { store, dispatcher, bulkCreate } = setup();
    expect(groupOf(store, 773)).toBe('Jaune');

    dispatcher.dispatch(membershipWheelProgressEvents.toggle({ memberId: 773, wheelId: 1 }));
    dispatcher.dispatch(membershipWheelProgressEvents.save());
    TestBed.tick();

    expect(bulkCreate).toHaveBeenCalledWith([
      expect.objectContaining({ member_id: 773, wheel_id: 1 }),
    ]);
    expect(store.error()).toBeNull();
    expect(store.selectedCount()).toBe(0);
    expect(groupOf(store, 773)).toBe('Verte');
  });

  it('moves the members as the API stored them, whatever the answer of the save', () => {
    const { store, dispatcher, bulkCreate, wheelProgress } = setup();
    // An answer without the created assignments
    bulkCreate.mockReturnValue(of([]));

    dispatcher.dispatch(membershipWheelProgressEvents.toggle({ memberId: 773, wheelId: 1 }));
    dispatcher.dispatch(membershipWheelProgressEvents.save());
    TestBed.tick();

    expect(wheelProgress).toHaveBeenCalledTimes(2);
    expect(store.saving()).toBe(false);
    expect(groupOf(store, 773)).toBe('Verte');
  });
});
