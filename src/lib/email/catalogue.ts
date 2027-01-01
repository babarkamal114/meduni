import type { Invoice } from '@/lib/orders/invoices';
import * as emails from './templates/emails';

/** Every email the site sends, with made-up details, for the admin preview. */
export interface Sample {
  id: string;
  name: string;
  /** When it goes out. */
  when: string;
  group: 'Account' | 'Tickets' | 'Learning' | 'Messages';
  attached?: string;
  make: () => emails.Email;
}

const inDays = (days: number, hour: number): string => {
  const date = new Date(Date.now() + days * 86_400_000);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
};
const name = 'Sara Malik';
const session = (): Parameters<typeof emails.ticketEmail>[0]['session'] => ({ id: 'sample', slug: 'sample', title: 'ECG masterclass: 10 diagnoses to know', expert: 'Example speaker, consultant cardiologist', duration: '2 hours', scheduledAt: inDays(20, 17) });
const order = 'MU-1A2B3C4D';

export const sampleInvoice = (): Invoice => ({
  id: 'sample',
  number: 42,
  userId: null,
  webinarId: null,
  courseId: null,
  kind: 'webinar',
  paymentIntentId: 'pi_sample',
  description: session().title,
  detail: session().expert,
  buyerName: name,
  buyerEmail: 'sara@example.ac.uk',
  amountPence: 300,
  refundedPence: 0,
  issuedAt: new Date().toISOString(),
  refundedAt: null,
});

export const SAMPLES: Sample[] = [
  { id: 'verify-code', name: 'Sign-up code', when: 'Someone signs up, or asks for a new code', group: 'Account', make: () => emails.verifyCodeEmail({ name, code: '482913' }) },
  { id: 'sign-in-code', name: 'Sign-in code', when: 'Someone signs in with the right password', group: 'Account', make: () => emails.signInCodeEmail({ name, code: '482913', minutes: 10 }) },
  { id: 'welcome', name: 'Welcome', when: 'They enter the right code', group: 'Account', make: () => emails.welcomeEmail({ name }) },
  { id: 'password-reset', name: 'Password reset', when: 'Someone asks to reset their password', group: 'Account', make: () => emails.passwordResetEmail({ name, url: '#' }) },
  { id: 'password-changed', name: 'Password changed', when: 'A password is changed', group: 'Account', make: () => emails.passwordChangedEmail({ name, changedAt: new Date().toISOString() }) },
  { id: 'ticket', name: 'Ticket and invoice', when: 'A webinar is paid for', group: 'Tickets', attached: 'Invoice as a PDF, and a calendar file', make: () => emails.ticketEmail({ name, session: session(), order, paid: { invoiceNumber: 42, amountPence: 300 } }) },
  { id: 'ticket-new', name: 'Ticket for someone new', when: 'A webinar is paid for by someone with no account', group: 'Tickets', attached: 'Invoice as a PDF, and a calendar file', make: () => emails.ticketEmail({ name, finishUrl: '#', session: session(), order, paid: { invoiceNumber: 42, amountPence: 300 } }) },
  { id: 'course', name: 'Course and invoice', when: 'A course is paid for', group: 'Learning', attached: 'Invoice as a PDF', make: () => emails.courseEmail({ name, course: 'ECG from first principles', facts: '12 lessons, 3 quizzes', slug: 'sample', hasCertificate: true, paid: { invoiceNumber: 43, amountPence: 2000 } }) },
  { id: 'free-ticket', name: 'Webinar invite', when: 'You invite someone to a webinar for free', group: 'Tickets', attached: 'A calendar file', make: () => emails.ticketEmail({ name, session: session(), order }) },
  { id: 'free-ticket-new', name: 'Webinar invite for someone new', when: 'You invite someone who has no account', group: 'Tickets', attached: 'A calendar file', make: () => emails.ticketEmail({ name: null, finishUrl: '#', session: session(), order }) },
  { id: 'course-given', name: 'Course invite', when: 'You invite someone to a paid course for free', group: 'Learning', make: () => emails.courseEmail({ name, course: 'ECG from first principles', facts: '12 lessons, 3 quizzes', slug: 'sample', hasCertificate: true }) },
  { id: 'reminder-day', name: 'Reminder, the day before', when: '24 hours before a session', group: 'Tickets', make: () => emails.reminderEmail({ name, session: { ...session(), scheduledAt: inDays(1, 17) }, order, isSoon: false }) },
  { id: 'reminder-hour', name: 'Reminder, an hour before', when: 'An hour before a session', group: 'Tickets', make: () => emails.reminderEmail({ name, session: { ...session(), scheduledAt: inDays(0, 17) }, order, isSoon: true }) },
  { id: 'moved', name: 'New date', when: 'You change the date and choose to email ticket holders', group: 'Tickets', attached: 'A calendar file', make: () => emails.movedEmail({ name, session: session(), order, before: inDays(10, 18), isPaid: true }) },
  { id: 'cancelled', name: 'Cancelled', when: 'You delete a webinar that has not happened yet', group: 'Tickets', make: () => emails.cancelledEmail({ name, session: session(), isPaid: true }) },
  { id: 'refund', name: 'Refund', when: 'You refund a payment in Stripe', group: 'Tickets', make: () => emails.refundEmail({ name, description: session().title, amountPence: 300, isFull: true, invoiceNumber: 42 }) },
  { id: 'replay', name: 'Replay ready', when: 'You add a replay and choose to email ticket holders', group: 'Tickets', make: () => emails.replayEmail({ name, session: session() }) },
  { id: 'course-started', name: 'Course started', when: 'Someone finishes the first lesson of a course', group: 'Learning', make: () => emails.courseStartedEmail({ name, course: 'Clinical essentials', slug: 'sample', total: 27, next: 'Taking the history', hasFinalQuiz: true }) },
  { id: 'final-quiz-open', name: 'Final quiz open', when: 'Someone finishes every module of a course', group: 'Learning', make: () => emails.finalQuizEmail({ name, course: 'Clinical essentials', slug: 'sample', questions: 20, passPercent: 80 }) },
  { id: 'certificate', name: 'Certificate', when: 'Someone passes the final quiz of a course', group: 'Learning', make: () => emails.certificateEmail({ name, course: 'Clinical essentials', slug: 'sample' }) },
  { id: 'enquiry', name: 'Enquiry, to your team', when: 'Someone sends the contact form', group: 'Messages', make: () => emails.enquiryEmail({ name, email: 'sara@example.ac.uk', about: 'Group Booking', message: 'Hello,\n\nWe are a society of 40 students and would like a session on ECGs in March. What would it cost?' }) },
  { id: 'enquiry-received', name: 'Enquiry received', when: 'Someone sends the contact form', group: 'Messages', make: () => emails.enquiryReceivedEmail() },
  { id: 'news', name: 'News', when: 'You announce something and choose to send emails', group: 'Messages', make: () => emails.newsEmail({ name, news: { kind: 'webinar', title: session().title, description: session().expert, link: '/webinars', label: 'View webinar' }, unsubscribeUrl: '#' }) },
];
