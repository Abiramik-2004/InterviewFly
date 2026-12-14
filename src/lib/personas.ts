import type { InterviewType } from './interviewTypes'

/**
 * The AI interviewer's "face" for each interview type. Photos live in src/assets/people/.
 * Several types can share one photo; give a type its own photo by changing the name here.
 */
export const PERSONAS: Record<InterviewType, { photo: string; role: string }> = {
  DSA: { photo: 'interviewer-dsa', role: 'Senior Software Engineer' },
  Java: { photo: 'interviewer-dsa', role: 'Senior Java Engineer' },
  Python: { photo: 'interviewer-dsa', role: 'Python Engineer' },
  JavaScript: { photo: 'interviewer-dsa', role: 'Frontend Engineer' },
  SQL: { photo: 'interviewer-design', role: 'Database Engineer' },
  'CS Fundamentals': { photo: 'interviewer-design', role: 'Engineering Lead' },
  'System Design': { photo: 'interviewer-design', role: 'Staff Architect' },
  Behavioral: { photo: 'interviewer-behavioral', role: 'Hiring Manager' },
    'Critical Thinking': { photo: 'interviewer-design', role: 'Analytics Lead' },
  Personality: { photo: 'interviewer-behavioral', role: 'HR Manager' },
}