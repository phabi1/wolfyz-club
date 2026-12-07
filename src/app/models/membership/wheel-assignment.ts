import type { Wheel } from "./wheel";

export type WheelAssignment = {
  id: number;
  member_id: number;
  wheel_id: number;
  wheel: Wheel | null;
  /** Unix timestamp (seconds) */
  assigned_at: number | null;
}
