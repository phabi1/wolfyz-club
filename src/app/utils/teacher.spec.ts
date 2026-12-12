import { coachName, pickedTeachers, teacherOptions } from './teacher';

describe('teacher utils', () => {
  // Fictitious accounts
  const coaches = [
    { id: 'coach-2', name: 'Camille', firstname: 'Camille', lastname: 'Coach', email: 'camille@example.com' },
    { id: 'coach-1', name: 'alex', firstname: null, lastname: null, email: 'alex@example.com' },
  ];

  it('names a coach by first and last name, else by account name', () => {
    expect(coachName(coaches[0])).toBe('Camille Coach');
    expect(coachName(coaches[1])).toBe('alex');
  });

  it('offers the coaches and keeps the teachers who are not coaches anymore', () => {
    const options = teacherOptions(coaches, [{ user_id: 'old', name: 'Dominique Ancien' }]);
    expect(options.map((option) => option.user_id)).toEqual(['coach-1', 'coach-2', 'old']);
  });

  it('gives the picked teachers only when they changed', () => {
    const options = teacherOptions(coaches);
    expect(pickedTeachers(options, ['coach-1', 'coach-2'], ['coach-2', 'coach-1'])).toBeNull();
    expect(pickedTeachers(options, ['coach-1'], [])).toEqual([]);
    expect(pickedTeachers(options, [], ['coach-2'])).toEqual([
      { user_id: 'coach-2', name: 'Camille Coach', email: 'camille@example.com' },
    ]);
  });
});
