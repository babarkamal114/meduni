import { z } from 'zod';
import type { ZodError } from 'zod';

export function formatZodFieldErrors(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const field = (issue.path[0] as string) ?? '_form';
    fieldErrors[field] ??= [issue.message];
  }
  return fieldErrors;
}

const title = z.string().trim().min(1, 'Add a title').max(200, 'Keep the title under 200 characters');
const text = (max: number): z.ZodString => z.string().trim().max(max, `Keep this under ${max.toLocaleString('en-GB')} characters`);
const link = z
  .string()
  .trim()
  .refine((value) => value === '' || /^\/\S/.test(value) || /^https?:\/\/\S+\.\S+/.test(value) || /^http:\/\/localhost/.test(value), 'Enter a full link, starting with https://');
const percent = z.number('Enter a number from 1 to 100').int('Use a whole number').min(1, 'Enter a number from 1 to 100').max(100, 'Enter a number from 1 to 100');
const slug = z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens');

/** One right answer per question, because learners can only pick one. */
export const questionsSchema = z.array(
  z
    .object({
      id: z.string().min(1),
      question: z.string().trim().min(1, 'has no wording'),
      explanation: z.string().trim().max(2000).optional(),
      options: z.array(z.object({ id: z.string().min(1), label: z.string().trim().min(1, 'has an empty answer'), correct: z.boolean() })).min(2, 'needs at least two answers').max(6),
    })
    .refine((value) => value.options.filter((option) => option.correct).length === 1, 'needs one right answer')
);

/** The same questions while a quiz is still a draft, when they can be half written. */
const draftQuestionsSchema = z.array(
  z.object({
    id: z.string().min(1),
    question: z.string().trim(),
    explanation: z.string().trim().max(2000).optional(),
    options: z.array(z.object({ id: z.string().min(1), label: z.string().trim(), correct: z.boolean() })).max(6),
  })
);

/** How many questions a learner could not answer yet. */
export function unfinishedQuestions(questions: unknown): number {
  const list = (Array.isArray(questions) ? questions : []) as { question?: string; options?: { label?: string; correct?: boolean }[] }[];
  return list.filter(({ question, options = [] }) => !question?.trim() || options.filter((option) => option.label?.trim()).length < 2 || !options.some((option) => option.correct && option.label?.trim())).length;
}

/** Turns the first quiz problem into a sentence that says which question it is. */
export function questionError(error: ZodError): string | null {
  const issue = error.issues.find((item) => item.path[0] === 'questions');
  if (!issue) return null;
  return typeof issue.path[1] === 'number' ? `Question ${issue.path[1] + 1} ${issue.message}.` : `${issue.message}.`;
}

export const webinarSchema = z.object({
  title,
  slug: slug.or(z.literal('')),
  expert: z.string().trim().min(1, 'Add the speaker').max(200),
  discipline: text(100),
  outcomes: z.array(z.string().trim().max(300)).max(20),
  duration: z.string().trim().min(1, 'Choose a length').max(50),
  price: z.number('Enter a price in pounds').min(0.3, 'Stripe cannot take less than £0.30').max(5000, 'Check the price').nullable(),
  scheduledAt: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d/, 'Choose a date and time').or(z.literal('')),
  status: z.enum(['live', 'upcoming', 'recorded']),
  joinUrl: link,
  replayUrl: link,
});

export const courseSchema = z.object({
  title,
  slug: slug.or(z.literal('')),
  description: text(2000),
  coverUrl: link,
  lockMode: z.enum(['course', 'module', 'off']),
  isPaid: z.boolean(),
  /** In pounds. Only counts when the course is paid. */
  price: z.number('Enter a price in pounds').max(5000, 'Check the price').nullable(),
}).refine(({ isPaid, price }) => !isPaid || (price ?? 0) >= 0.3, { path: ['price'], message: 'Enter a price of £0.30 or more, or make the course free' });

export const moduleSchema = z.object({ title, slug: slug.or(z.literal('')), description: text(2000), passPercent: percent });

export const lessonSchema = z.object({
  title,
  isQuiz: z.boolean(),
  minutes: z.number('Enter minutes as a number').int().min(1, 'Enter at least 1 minute').max(600, 'Check the length').nullable(),
  body: text(300_000),
  videoUrl: link,
  videoMinutes: z.number('Enter minutes as a number').int().min(1).max(600).nullable(),
  questions: questionsSchema.max(50, 'Keep a quiz to 50 questions'),
});

export const draftLessonSchema = lessonSchema.extend({ questions: draftQuestionsSchema.max(50, 'Keep a quiz to 50 questions') });

export const finalQuizSchema = z.object({
  intro: text(20_000),
  passPercent: percent,
  isLive: z.boolean(),
  questions: questionsSchema.min(1, 'Add at least one question before you open it').max(100, 'Keep a quiz to 100 questions'),
});

export const draftFinalQuizSchema = finalQuizSchema.extend({ questions: draftQuestionsSchema.max(100, 'Keep a quiz to 100 questions') });

export const caseSchema = z.object({
  title,
  slug: slug.or(z.literal('')),
  description: text(2000),
  coverImageUrl: link,
  specialty: text(100),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  estimatedTime: text(100),
  outcomeTitle: text(200),
  outcomeBody: text(10_000),
  outcomeImageUrl: link,
  passPercent: percent,
  questions: questionsSchema.max(50),
  steps: z
    .array(
      z.object({
        key: z.string().min(1),
        title: z.string().trim(),
        narrative: z.string().trim().max(10_000),
        imageUrl: link,
        imageAlt: z.string().trim().max(300),
        choices: z.array(z.object({ label: z.string().trim(), next: z.string().min(1), correct: z.boolean() })).max(6),
      })
    )
    .max(30),
});

export const materialSchema = z.object({
  type: z.enum(['pdf', 'video', 'quiz']),
  title,
  description: text(5000),
  meta: text(100),
  estimatedTime: text(100),
  fileUrl: link,
  questions: questionsSchema.max(50),
});

export type WebinarInput = z.input<typeof webinarSchema>;
export type CourseInput = z.input<typeof courseSchema>;
export type ModuleInput = z.input<typeof moduleSchema>;
export type LessonInput = z.input<typeof lessonSchema>;
export type FinalQuizInput = z.input<typeof draftFinalQuizSchema>;
export type CaseInput = z.input<typeof caseSchema>;
export type MaterialInput = z.input<typeof materialSchema>;
