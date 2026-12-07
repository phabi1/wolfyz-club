import type { Wheel } from '../../models/membership/wheel';
import { nextWheels } from '../../utils/membership/wheels';
import { unserializeWheel } from './wheel.service';

describe('unserializeWheel', () => {
  // As the API gives them: a NULL parent_id comes as 0
  const fromApi: Wheel[] = [
    { id: 1, title: 'Jaune', color: '#FFFF00', parent_id: 0 as unknown as null },
    { id: 2, title: 'Verte', color: '#00FF00', parent_id: 1 },
  ];

  it('gives no parent to the first wheel', () => {
    expect(fromApi.map(unserializeWheel).map((wheel) => wheel.parent_id)).toEqual([null, 1]);
  });

  it('gives the first wheel to a member without wheel', () => {
    expect(nextWheels([], fromApi.map(unserializeWheel)).map((wheel) => wheel.id)).toEqual([1]);
  });
});
