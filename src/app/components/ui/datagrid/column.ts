/**
 * Place of a column in the card shown for a row on small screens: `leading`
 * before the text (an avatar), `title` columns make the first line (bold),
 * `subtitle` the muted line under it, `aside` stays on the right, `hide` is
 * left out; the others are listed as label / value pairs.
 */
export type DatagridMobilePlace = 'leading' | 'title' | 'subtitle' | 'aside' | 'hide';

export type DatagridColumn = {
  name: string;
  header: string;
  data?: string;
  type?: string;
  cell?: string | { type: string; options: Record<string, any> };
  filterable?: boolean | { type: string; options: Record<string, any>; row?: number };
  /** Right-aligned with tabular figures (amounts, counts). */
  align?: 'start' | 'end';
  mobile?: DatagridMobilePlace;
};
