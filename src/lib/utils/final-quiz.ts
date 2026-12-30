import type { LearnerCourse } from '@/lib/data/learner';

/** The final quiz is the one thing left to do. */
export const isFinalNext = (course: Pick<LearnerCourse, 'finalQuiz'>): boolean => Boolean(course.finalQuiz?.isOpen && !course.finalQuiz.passed);
