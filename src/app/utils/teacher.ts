import type { LessonTeacher } from '../models/membership/attendance';
import type { Coach } from '../models/user/user';

/** The name of a coach, as kept for the lesson */
export function coachName(coach: Coach): string {
  const name = [coach.firstname, coach.lastname].filter(Boolean).join(' ');
  return name || coach.name || coach.email || coach.id;
}

/**
 * The teachers that can be picked for a lesson, by name: the coaches, and the
 * current teachers who are not coaches anymore (kept until removed)
 */
export function teacherOptions(coaches: Coach[], teachers: LessonTeacher[] = []): LessonTeacher[] {
  const options: LessonTeacher[] = coaches.map((coach) => ({
    user_id: coach.id,
    name: coachName(coach),
    email: coach.email,
  }));
  for (const teacher of teachers) {
    if (!options.some((option) => option.user_id === teacher.user_id)) {
      options.push(teacher);
    }
  }
  return options.sort((a, b) => (a.name ?? a.user_id).localeCompare(b.name ?? b.user_id));
}

/** The picked teachers, to save them (null: unchanged) */
export function pickedTeachers(
  options: LessonTeacher[],
  initial: string[],
  picked: string[],
): LessonTeacher[] | null {
  const same = initial.length === picked.length && initial.every((id) => picked.includes(id));
  return same ? null : options.filter((option) => picked.includes(option.user_id));
}

/** The label of a teacher in a list */
export function teacherLabel(teacher: LessonTeacher): string {
  return teacher.name || teacher.user_id;
}
