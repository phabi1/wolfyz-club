import type { Wheel } from '../../models/membership/wheel';
import { currentWheels, nextWheels, wheelOrder } from './wheels';

const wheel = (id: number, parent_id: number | null): Wheel => ({
  id,
  title: `Wheel ${id}`,
  color: '#000000',
  parent_id,
});

// 1 > 2 > 3 > 4 > 5 and 3 > 6 > 7
const wheels = [wheel(7, 6), wheel(1, null), wheel(2, 1), wheel(3, 2), wheel(4, 3), wheel(5, 4), wheel(6, 3)];
const ids = (list: Wheel[]) => list.map((w) => w.id);

describe('currentWheels', () => {
  it('gives nothing to a member without wheel', () => {
    expect(currentWheels([], wheels)).toEqual([]);
  });

  it('gives the last wheel of the path', () => {
    expect(ids(currentWheels([1, 2, 3], wheels))).toEqual([3]);
  });

  it('gives the last wheel of each branch', () => {
    expect(ids(currentWheels([1, 2, 3, 4, 6, 7], wheels))).toEqual([7, 4]);
  });
});

describe('nextWheels', () => {
  it('gives the first wheels to a member without wheel', () => {
    expect(ids(nextWheels([], wheels))).toEqual([1]);
  });

  it('gives the following wheel', () => {
    expect(ids(nextWheels([1], wheels))).toEqual([2]);
  });

  it('gives every branch at a fork', () => {
    expect(ids(nextWheels([1, 2, 3], wheels))).toEqual([4, 6]);
  });

  it('gives the wheel left in a branch', () => {
    expect(ids(nextWheels([1, 2, 3, 4], wheels))).toEqual([5, 6]);
  });

  it('gives nothing at the end of the path', () => {
    expect(ids(nextWheels([1, 2, 3, 4, 5, 6, 7], wheels))).toEqual([]);
  });
});

describe('wheelOrder', () => {
  it('sorts the wheels by depth then id', () => {
    expect(ids(wheelOrder(wheels))).toEqual([1, 2, 3, 4, 6, 5, 7]);
  });
});
