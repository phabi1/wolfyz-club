/** A member on the attendance sheet of a lesson */
export type AttendanceMember = {
  member_id: number;
  firstname: string;
  lastname: string;
  avatar_url: string | null;
  birthdate: number | null;
  /** False for a member recorded at this date, then unenrolled from the lesson */
  enrolled: boolean;
  /** null until the attendance is taken */
  present: boolean | null;
};

/** A teacher of a lesson: an account of the auth server, who takes its attendance */
export type LessonTeacher = {
  user_id: string;
  name: string | null;
  /** Only given to the pages managing the teachers */
  email?: string | null;
};

/** The attendance sheet of a lesson at a date */
export type LessonAttendance = {
  lesson: {
    id: number;
    title: string;
    day: number;
    lesson_start: Date;
    lesson_end: Date;
  };
  /** YYYY-MM-DD */
  date: string;
  /** null until the attendance is taken at this date */
  occurrence: { id: number; comment: string | null } | null;
  members: AttendanceMember[];
  teachers: LessonTeacher[];
  /** The user may take the attendance: teacher of the lesson, or manager of the campaign */
  can_edit: boolean;
};

/** A dated occurrence of a lesson, with its attendance count */
export type LessonOccurrence = {
  id: number;
  lesson_id: number;
  date: Date;
  comment: string | null;
  present_nb: number;
  recorded_nb: number;
};
