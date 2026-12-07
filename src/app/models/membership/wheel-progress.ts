/** A wheel obtained by a member, as given by the wheel progress of a campaign */
export type WheelProgressAssignment = {
  id: number;
  wheel_id: number;
  /** Unix timestamp (seconds) */
  assigned_at: number | null;
};

/** A member of a campaign with all the wheels they obtained */
export type WheelProgressMember = {
  member_id: number;
  firstname: string;
  lastname: string;
  assignments: WheelProgressAssignment[];
};
