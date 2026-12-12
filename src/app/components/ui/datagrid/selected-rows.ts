/**
 * Rows selected in a datagrid. With reverse, every row matching the current
 * filters is selected except the ids listed.
 */
export type SelectedRows = { reverse: boolean; ids: (string | number)[] };

export const EMPTY_SELECTION: SelectedRows = { reverse: false, ids: [] };

/** Adds the ids missing from the list and removes those in it. */
export function toggleIds(ids: (string | number)[], toggled: (string | number)[]) {
  const added = toggled.filter((id) => !ids.includes(id));
  return [...ids.filter((id) => !toggled.includes(id)), ...added];
}
