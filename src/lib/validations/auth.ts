import { z } from 'zod';
import type { ZodError } from 'zod';
import { isPersonName } from '@/lib/auth/names';

export const signInSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const newPasswordSchema = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(72, 'Use 72 characters or fewer');

export const personNameSchema = z
  .string()
  .trim()
  .min(2, 'Enter your full name')
  .max(80, 'Keep your name under 80 characters')
  .refine(isPersonName, 'Use letters only, as your name should appear on a certificate');

export const signUpSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
  password: newPasswordSchema,
  full_name: personNameSchema,
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

/** Maps Zod validation errors to field name -> first message per field for form display. */
export function formatZodFieldErrors(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const field = (issue.path[0] as string) ?? '_form';
    if (!fieldErrors[field]) fieldErrors[field] = [];
    if (fieldErrors[field].length === 0) fieldErrors[field].push(issue.message);
  }
  return fieldErrors;
}

