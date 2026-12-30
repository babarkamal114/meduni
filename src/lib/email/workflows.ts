import { siteConfig } from '@/config/site';
import { canPrintName } from '@/lib/certificate/design';
import { isFinalNext } from '@/lib/utils/final-quiz';
import { CODE_MINUTES } from '@/lib/auth/password-step';
import { finishUrl } from '@/lib/auth/finish-link';
import { getMarketingOptedInUsers } from '@/lib/data/email-preferences';
import { getCatalogue, lessonCount } from '@/lib/data/catalogue';
import { readCourses } from '@/lib/data/courses';
import { findLesson } from '@/lib/data/learner';
import { formatInvoiceNumber, formatTicketNumber } from '@/lib/orders/format';
import type { Invoice } from '@/lib/orders/invoices';
import { homePath, type ProductKind } from '@/lib/orders/paths';
import { invoicePdf } from '@/lib/pdf/invoice-document';
import { createAdminClient } from '@/lib/supabase/admin';
import { calendarFile, type Session } from '@/lib/utils/calendar';
import { hasResend, sendNewsWithResend } from './resend';
import { renderEmail } from './render';
import { deliver, deliverAll, sentRecently } from './send';
import * as emails from './templates/emails';
import type { Attachment, SendResult } from './types';
import { getUnsubscribeUrl } from './unsubscribe';

/**
 * One function for each thing that happens on the site and needs an email.
 * Codes and resets are sent by the pages that make them, through the functions at the top.
 */
const db = (): any => createAdminClient();

interface Reader {
  id: string;
  email: string;
  name: string | null;
  isVerified?: boolean;
}

/** Where the button in an email should go for someone who has no password yet. Null for everyone else. */
const finishFor = (person: Reader, slug: string, isReplay = false): string | null => finishAt(person, `/dashboard/webinars/${slug}${isReplay ? '/replay' : ''}`);
const finishAt = (person: Reader, path: string): string | null => (person.isVerified === false ? finishUrl(person, path) : null);

async function readPeople(ids: string[]): Promise<Map<string, Reader>> {
  const people = new Map<string, Reader>();
  for (let at = 0; at < ids.length; at += 100) {
    const { data } = await db().from('profiles').select('id, email, full_name, email_verified_at').in('id', ids.slice(at, at + 100));
    for (const row of data ?? []) if (row.email) people.set(row.id, { id: row.id, email: row.email, name: row.full_name, isVerified: Boolean(row.email_verified_at) });
  }
  return people;
}
const readPerson = async (id: string): Promise<Reader | null> => (await readPeople([id])).get(id) ?? null;

// Accounts

export const sendCode = (user: Reader, code: string): Promise<SendResult> =>
  deliver({ to: user.email, userId: user.id, kind: 'verify-code', email: emails.verifyCodeEmail({ name: user.name, code }), isSecret: true });

export const sendSignInCode = (user: Reader, code: string): Promise<SendResult> =>
  deliver({ to: user.email, userId: user.id, kind: 'sign-in-code', email: emails.signInCodeEmail({ name: user.name, code, minutes: CODE_MINUTES }), isSecret: true });

export async function sendWelcome(userId: string): Promise<void> {
  const user = await readPerson(userId);
  if (user) await deliver({ to: user.email, userId, kind: 'welcome', key: `welcome:${userId}`, email: emails.welcomeEmail(user) });
}

export const sendPasswordReset = (user: Reader, url: string): Promise<SendResult> =>
  deliver({ to: user.email, userId: user.id, kind: 'password-reset', email: emails.passwordResetEmail({ name: user.name, url }), isSecret: true });

export async function sendPasswordChanged(user: Reader): Promise<void> {
  await deliver({ to: user.email, userId: user.id, kind: 'password-changed', email: emails.passwordChangedEmail({ name: user.name, changedAt: new Date().toISOString() }) });
}

// Tickets

interface WebinarRow {
  id: string;
  slug: string;
  title: string;
  expert: string | null;
  duration: string | null;
  scheduled_at: string | null;
  status: string;
}

interface TicketRow {
  id: string;
  user_id: string;
  created_at: string;
  stripe_payment_intent_id: string | null;
}

const toSession = (row: WebinarRow): Session => ({ id: row.id, slug: row.slug, title: row.title, expert: row.expert ?? '', duration: row.duration ?? 'TBA', scheduledAt: row.scheduled_at });

function calendarOf(session: Session): Attachment[] {
  const file = calendarFile(session);
  return file ? [{ name: `${session.slug}.ics`, type: 'text/calendar; charset=utf-8', content: Buffer.from(file) }] : [];
}

async function invoiceFile(invoice: Invoice): Promise<Attachment[]> {
  try {
    return [{ name: `MedUni-invoice-${formatInvoiceNumber(invoice.number)}.pdf`, type: 'application/pdf', content: await invoicePdf(invoice) }];
  } catch (error) {
    // The ticket matters more. The invoice can still be downloaded from the dashboard.
    console.error('[email] The invoice PDF was not made:', error);
    return [];
  }
}

/** `again` marks a copy the buyer asked for. Without it, one payment only ever sends one ticket. */
export async function sendTicket(userId: string, webinarId: string, payment?: Payment, again?: string): Promise<SendResult> {
  const [person, webinar, ticket] = await Promise.all([
    readPerson(userId),
    db().from('webinars').select('*').eq('id', webinarId).maybeSingle(),
    db().from('webinar_registrations').select('id').eq('user_id', userId).eq('webinar_id', webinarId).maybeSingle(),
  ]);
  if (!person || !webinar.data || !ticket.data) return { ok: false, error: 'The ticket could not be found.' };
  const session = toSession(webinar.data);
  const isLate = webinar.data.status === 'recorded';
  const invoice = payment?.invoice;
  return deliver({
    to: person.email,
    userId,
    kind: payment ? 'ticket' : 'free-ticket',
    key: `ticket:${payment?.paymentIntentId ?? ticket.data.id}${again ? `:${again}` : ''}`,
    email: emails.ticketEmail({ name: person.name, finishUrl: finishFor(person, session.slug, isLate), session, order: formatTicketNumber(ticket.data.id), paid: invoice && { invoiceNumber: invoice.number, amountPence: invoice.amountPence }, isLate }),
    attachments: [...(invoice ? await invoiceFile(invoice) : []), ...(isLate ? [] : calendarOf(session))],
  });
}

interface Payment {
  invoice: Invoice | null;
  paymentIntentId: string;
}

/** The way in to a course that was bought, or given by an admin. */
export async function sendCourse(userId: string, courseId: string, payment?: Payment, again?: string): Promise<SendResult> {
  const [person, course, listed] = await Promise.all([
    readPerson(userId),
    db().from('learning_courses').select('slug, title').eq('id', courseId).maybeSingle(),
    getCatalogue().then(({ courses }) => courses.find((item) => item.id === courseId)),
  ]);
  if (!person || !course.data) return { ok: false, error: 'The course could not be found.' };
  const { slug, title } = course.data as { slug: string; title: string };
  const invoice = payment?.invoice;
  return deliver({
    to: person.email,
    userId,
    kind: payment ? 'course-bought' : 'course-given',
    // Someone can lose a course and be given it again, so only a payment is limited to one email.
    key: payment && `course:${payment.paymentIntentId}${again ? `:${again}` : ''}`,
    email: emails.courseEmail({
      name: person.name,
      finishUrl: finishAt(person, homePath('course', slug)),
      course: title,
      facts: listed ? lessonCount(listed.modules.flatMap((module) => module.lessons)) : '',
      slug,
      hasCertificate: Boolean(listed?.hasCertificate),
      paid: invoice && { invoiceNumber: invoice.number, amountPence: invoice.amountPence },
    }),
    attachments: invoice ? await invoiceFile(invoice) : [],
  });
}

/** The one email after a payment. */
export const sendPurchase = (kind: ProductKind, userId: string, productId: string, payment: Payment, again?: string): Promise<SendResult> =>
  (kind === 'webinar' ? sendTicket : sendCourse)(userId, productId, payment, again);

interface Refund {
  kind: ProductKind;
  userId: string | null;
  fallbackEmail?: string;
  key: string;
  description: string;
  amountPence: number;
  isFull: boolean;
  invoiceNumber: number | null;
}

export async function sendRefund({ userId, fallbackEmail, key, ...refund }: Refund): Promise<void> {
  const person = userId ? await readPerson(userId) : null;
  const to = person?.email ?? fallbackEmail;
  if (to) await deliver({ to, userId: person?.id, kind: 'refund', key, email: emails.refundEmail({ name: person?.name, ...refund }) });
}

export interface Holder {
  person: Reader;
  ticket: TicketRow;
}

export async function readHolders(webinarId: string): Promise<Holder[]> {
  const tickets: TicketRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data } = await db().from('webinar_registrations').select('id, user_id, created_at, stripe_payment_intent_id').eq('webinar_id', webinarId).order('id').range(from, from + 999);
    tickets.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  const people = await readPeople(tickets.map((ticket) => ticket.user_id));
  return tickets.flatMap((ticket) => {
    const person = people.get(ticket.user_id);
    return person ? [{ person, ticket }] : [];
  });
}

async function readSession(webinarId: string): Promise<Session | null> {
  const { data } = await db().from('webinars').select('*').eq('id', webinarId).maybeSingle();
  return data ? toSession(data) : null;
}

export async function sendMoved(webinarId: string, before: string | null): Promise<{ sent: number; failed: number }> {
  const session = await readSession(webinarId);
  if (!session?.scheduledAt) return { sent: 0, failed: 0 };
  return deliverAll(
    (await readHolders(webinarId)).map(({ person, ticket }) => ({
      to: person.email,
      userId: person.id,
      kind: 'moved',
      // Moving it away and back again is still news, so the old date is part of the key.
      key: `moved:${ticket.id}:${before ?? 'none'}:${session.scheduledAt}`,
      email: emails.movedEmail({ name: person.name, finishUrl: finishFor(person, session.slug), session, order: formatTicketNumber(ticket.id), before, isPaid: Boolean(ticket.stripe_payment_intent_id) }),
      attachments: calendarOf(session),
    }))
  );
}

export async function sendReplayReady(webinarId: string): Promise<{ sent: number; failed: number }> {
  const session = await readSession(webinarId);
  if (!session) return { sent: 0, failed: 0 };
  return deliverAll(
    (await readHolders(webinarId)).map(({ person, ticket }) => ({ to: person.email, userId: person.id, kind: 'replay', key: `replay:${ticket.id}`, email: emails.replayEmail({ name: person.name, finishUrl: finishFor(person, session.slug, true), session }) }))
  );
}

/** Takes the session and holders as they were, because the webinar is gone by now. */
export async function sendCancelled(session: Session, holders: Holder[]): Promise<{ sent: number; failed: number }> {
  return deliverAll(
    holders.map(({ person, ticket }) => ({
      to: person.email,
      userId: person.id,
      kind: 'cancelled',
      key: `cancelled:${ticket.id}`,
      email: emails.cancelledEmail({ name: person.name, session, isPaid: Boolean(ticket.stripe_payment_intent_id) }),
    }))
  );
}

const HOUR = 3_600_000;

/** Runs on a timer. Sends a reminder the day before, and another in the last hour. */
export async function sendReminders(now = Date.now()): Promise<{ sent: number; failed: number }> {
  const tally = { sent: 0, failed: 0 };
  const { data, error } = await db()
    .from('webinars')
    .select('*')
    .neq('status', 'recorded')
    .gt('scheduled_at', new Date(now).toISOString())
    .lt('scheduled_at', new Date(now + 24 * HOUR).toISOString());
  if (error) throw new Error(error.message);
  for (const row of (data ?? []) as WebinarRow[]) {
    const session = toSession(row);
    const start = new Date(row.scheduled_at!).getTime();
    const isSoon = start - now <= HOUR;
    const holders = await readHolders(row.id);
    const { data: off } = await db().from('email_preferences').select('user_id').eq('purchase_emails', false).in('user_id', holders.map(({ person }) => person.id));
    const muted = new Set((off ?? []).map((item: { user_id: string }) => item.user_id));
    const result = await deliverAll(
      holders
        .filter(({ person }) => !muted.has(person.id))
        // Someone who booked a moment ago has just had their ticket by email.
        .filter(({ ticket }) => now - new Date(ticket.created_at).getTime() > (isSoon ? HOUR / 2 : 3 * HOUR))
        .map(({ person, ticket }) => ({
          to: person.email,
          userId: person.id,
          kind: isSoon ? 'reminder-hour' : 'reminder-day',
          // The time is part of the key, so a session that moves gets new reminders.
          key: `reminder-${isSoon ? 'hour' : 'day'}:${ticket.id}:${row.scheduled_at}`,
          needsLog: true,
          email: emails.reminderEmail({ name: person.name, finishUrl: finishFor(person, session.slug), session, order: formatTicketNumber(ticket.id), isSoon }),
        }))
    );
    tally.sent += result.sent;
    tally.failed += result.failed;
  }
  return tally;
}

/** Email records are only kept long enough to look into a problem. */
export async function clearOldLogs(): Promise<void> {
  await db().from('email_log').delete().lt('created_at', new Date(Date.now() - 90 * 24 * HOUR).toISOString());
  await db().from('rate_limits').delete().lt('resets_at', new Date().toISOString());
}

// Learning

/** Called each time a lesson is finished. Works out whether that is worth an email. */
export async function sendProgress(userId: string, lessonId: string): Promise<void> {
  try {
    const [person, place] = await Promise.all([readPerson(userId), findLesson(userId, lessonId)]);
    if (!person || !place) return;
    const { course } = place;
    if (isFinalNext(course)) {
      await deliver({
        to: person.email,
        userId,
        kind: 'final-quiz-open',
        key: `final-quiz-open:${userId}:${course.id}`,
        email: emails.finalQuizEmail({ name: person.name, course: course.title, slug: course.slug, questions: course.finalQuiz!.questions, passPercent: course.finalQuiz!.passPercent }),
      });
    } else if (course.done === 1 && course.total > 1) {
      await deliver({
        to: person.email,
        userId,
        kind: 'course-started',
        key: `course-started:${userId}:${course.id}`,
        email: emails.courseStartedEmail({ name: person.name, course: course.title, slug: course.slug, total: course.total, next: course.next?.lesson.title ?? null, hasFinalQuiz: Boolean(course.finalQuiz) }),
      });
    }
  } catch (error) {
    console.error('[email] Progress email failed:', error);
  }
}

/** Sent once, when someone passes the final quiz of a course. */
export async function sendCertificate(userId: string, courseId: string): Promise<void> {
  try {
    const [person, courses] = await Promise.all([readPerson(userId), readCourses()]);
    const course = courses?.find((item) => item.id === courseId);
    if (!person || !course) return;
    await deliver({ to: person.email, userId, kind: 'certificate', key: `certificate:${userId}:${courseId}`, email: emails.certificateEmail({ name: person.name, course: course.title, slug: course.slug }) });
  } catch (error) {
    console.error('[email] Certificate email failed:', error);
  }
}

// Messages and news

export async function sendEnquiry(enquiry: { name: string; email: string; about: string; message: string }): Promise<SendResult> {
  return deliver({ to: process.env.CONTACT_EMAIL?.trim() || siteConfig.contactEmail, kind: 'enquiry', email: emails.enquiryEmail(enquiry), replyTo: enquiry.email });
}

/** At most one a day to each address, so the form cannot be used to flood someone. */
export async function sendEnquiryReceived(to: string): Promise<void> {
  if (await sentRecently('enquiry-received', to.toLowerCase(), 24 * 3600)) return;
  await deliver({ to: to.toLowerCase(), kind: 'enquiry-received', email: emails.enquiryReceivedEmail(), needsLog: true });
}

export async function sendNews(news: emails.News): Promise<{ sent: number; failed: number }> {
  const tally = { sent: 0, failed: 0 };
  try {
    const people = await getMarketingOptedInUsers();
    const letter = (person: (typeof people)[number]): emails.Email => emails.newsEmail({ name: person.fullName && canPrintName(person.fullName) ? person.fullName : null, news, unsubscribeUrl: getUnsubscribeUrl(person.userId) });
    if (!hasResend()) {
      const result = await deliverAll(people.map((person) => ({ to: person.email, userId: person.userId, kind: 'news', email: letter(person) })));
      return result;
    }
    for (let at = 0; at < people.length; at += 100) {
      const group = people.slice(at, at + 100);
      const mails = await Promise.all(group.map(async (person) => ({ to: person.email, ...(await renderEmail(letter(person))), unsubscribeUrl: getUnsubscribeUrl(person.userId) })));
      const result = await sendNewsWithResend(mails);
      if (result.ok) tally.sent += group.length;
      else {
        tally.failed += group.length;
        console.error('[email] A group of news emails failed:', result.error);
      }
    }
  } catch (error) {
    console.error('[email] News was not sent:', error);
    tally.failed ||= 1;
  }
  return tally;
}
