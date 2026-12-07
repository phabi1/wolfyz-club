import type { Wheel } from '../../models/membership/wheel';

/**
 * The wheels a member is at: the assigned wheels none of whose children is
 * assigned (one per branch of the tree)
 */
export function currentWheels(assignedIds: Iterable<number>, wheels: Wheel[]): Wheel[] {
  const assigned = new Set(assignedIds);
  return wheels.filter(
    (wheel) =>
      assigned.has(wheel.id) &&
      !wheels.some((child) => child.parent_id === wheel.id && assigned.has(child.id)),
  );
}

/**
 * The wheels a member can obtain next: the children not assigned yet of their
 * assigned wheels, or the first wheels (roots) when they have none
 */
export function nextWheels(assignedIds: Iterable<number>, wheels: Wheel[]): Wheel[] {
  const assigned = new Set(assignedIds);
  if (!assigned.size) {
    return wheels.filter((wheel) => wheel.parent_id === null);
  }
  return wheels.filter(
    (wheel) =>
      wheel.parent_id !== null && assigned.has(wheel.parent_id) && !assigned.has(wheel.id),
  );
}

/** The wheels in the order of the path: by depth in the tree, then by id */
export function wheelOrder(wheels: Wheel[]): Wheel[] {
  const byId = new Map(wheels.map((wheel) => [wheel.id, wheel]));
  const depth = (wheel: Wheel): number => {
    let value = 0;
    const seen = new Set<number>();
    let parent = wheel.parent_id === null ? undefined : byId.get(wheel.parent_id);
    while (parent && !seen.has(parent.id)) {
      seen.add(parent.id);
      value++;
      parent = parent.parent_id === null ? undefined : byId.get(parent.parent_id);
    }
    return value;
  };
  return [...wheels].sort((a, b) => depth(a) - depth(b) || a.id - b.id);
}
