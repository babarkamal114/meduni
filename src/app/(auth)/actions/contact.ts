'use server';

import { z } from 'zod';
import { headers } from 'next/headers';
import { after } from 'next/server';
import { mayAsk } from '@/lib/assistant/limits';
import { sendEnquiry, sendEnquiryReceived } from '@/lib/email/workflows';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Please use a shorter name'),
  email: z.string().email('Please enter a valid email address'),
  subject: z.string().min(3, 'Subject must be at least 3 characters').max(100),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(5000, 'Please keep it under 5,000 characters'),
});

export async function submitContactForm(
  formData: FormData
): Promise<
  | { success: true; message?: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> }
> {
  try {
    const data = {
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      subject: formData.get('subject') as string,
      message: formData.get('message') as string,
    };

    const result = contactSchema.safeParse(data);

    if (!result.success) {
      const fieldErrors: Record<string, string[]> = {};
      result.error.issues.forEach((error) => {
        const field = error.path[0] as string;
        if (!fieldErrors[field]) {
          fieldErrors[field] = [];
        }
        fieldErrors[field].push(error.message);
      });

      return {
        success: false,
        error: 'Please correct the errors in the form',
        fieldErrors,
      };
    }

    const from = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';
    if (!mayAsk(`contact:${from}`)) return { success: false, error: 'You are sending messages very quickly. Please wait a minute and try again.' };

    const { name, email, subject, message } = result.data;
    const { ok: success, error } = await sendEnquiry({ name, email, about: subject, message });

    if (!success) {
      console.error('Contact form email error:', error);
      return {
        success: false,
        error: 'We couldn\'t send your message right now. Please try again or email us directly.',
      };
    }

    after(() => sendEnquiryReceived(email));
    return {
      success: true,
      message: 'Thank you for contacting us! We will get back to you soon.',
    };
  } catch (error) {
    console.error('Contact form error:', error);
    return {
      success: false,
      error: 'An error occurred while sending your message. Please try again later.',
    };
  }
}
