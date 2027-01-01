import { formatLength } from '@/components/marketing/webinar-format';
import { siteConfig } from '@/config/site';
import { formatInvoiceNumber, formatPounds } from '@/lib/orders/format';
import { sessionMinutes, type Session } from '@/lib/utils/calendar';
import { Action, Code, Facts, Links, Quote, TextLink, Ticket, Title, Words } from './kit';

export interface Email {
  subject: string;
  /** The line shown beside the subject in an inbox. */
  preview: string;
  body: React.ReactElement;
  reason?: string;
  unsubscribeUrl?: string;
}

const at = (path: string): string => `${siteConfig.url}${path}`;
const uk = (iso: string, options: Intl.DateTimeFormatOptions): string => new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/London', ...options });
const clock = (iso: string | number): string => new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' });

const dayOf = (iso: string): string => uk(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
function whenOf({ scheduledAt, duration }: Pick<Session, 'scheduledAt' | 'duration'>): string {
  if (!scheduledAt) return 'Date to be confirmed';
  return `${dayOf(scheduledAt)}, ${clock(scheduledAt)} to ${clock(new Date(scheduledAt).getTime() + sessionMinutes(duration) * 60_000)}, UK time`;
}

const firstName = (name: string | null | undefined): string => (name?.trim().split(/\s+/)[0] ?? '').slice(0, 40);
const Hello = ({ name }: { name?: string | null }): React.ReactElement => <Words>{firstName(name) ? `Hello ${firstName(name)},` : 'Hello,'}</Words>;

const ticketOf = (session: Session, number: string): React.ReactElement => (
  <Ticket
    title={session.title}
    speaker={session.expert}
    when={whenOf(session)}
    length={formatLength(session.duration)}
    number={number}
    day={session.scheduledAt ? uk(session.scheduledAt, { day: 'numeric' }) : 'TBC'}
    month={session.scheduledAt ? uk(session.scheduledAt, { month: 'long' }) : 'Date to follow'}
  />
);

interface Person {
  name?: string | null;
}

/** For someone who bought a ticket and has not chosen a password yet. */
interface Newcomer extends Person {
  finishUrl?: string | null;
}

const Open = ({ finishUrl, path, label }: Pick<Newcomer, 'finishUrl'> & { path: string; label: string }): React.ReactElement => (
  <>
    {finishUrl ? <Words>You have not chosen a password yet. It takes a few seconds, and then you go straight in.</Words> : null}
    <Action href={finishUrl ?? at(path)} label={finishUrl ? 'Choose a password' : label} />
  </>
);

export const verifyCodeEmail = ({ name, code }: Person & { code: string }): Email => ({
  subject: `${code} is your MedUni code`,
  preview: 'Enter it to confirm your email and open your account.',
  body: (
    <>
      <Title>Confirm your email</Title>
      <Hello name={name} />
      <Words>Enter this code on the page you signed up from:</Words>
      <Code value={code} />
      <Words>
        It works for one hour. Closed the page? <TextLink href={at('/verify-email')}>Enter your code here</TextLink>.
      </Words>
      <Words isQuiet>If you did not sign up to MedUni, ignore this email and nothing will happen. Never share the code with anyone. We will not ask you for it.</Words>
    </>
  ),
});

export const signInCodeEmail = ({ name, code, minutes }: Person & { code: string; minutes: number }): Email => ({
  subject: `${code} is your MedUni sign-in code`,
  preview: 'Enter it to finish signing in.',
  body: (
    <>
      <Title>Finish signing in</Title>
      <Hello name={name} />
      <Words>Enter this code on the sign-in page:</Words>
      <Code value={code} />
      <Words>It works for {minutes} minutes, and only once.</Words>
      <Words isQuiet>
        Was this not you? Then someone else knows your password. They cannot get in without this code, but <TextLink href={at('/reset-password')}>choose a new password</TextLink> now. Never share the code with anyone. We will not ask you for it.
      </Words>
    </>
  ),
});

export const welcomeEmail = ({ name }: Person): Email => ({
  subject: 'Welcome to MedUni',
  preview: 'Your account is ready. Here is where to start.',
  body: (
    <>
      <Title>Your account is ready</Title>
      <Hello name={name} />
      <Words>Thank you for joining. Every case study and free course is open to you now. Here are three good places to start:</Words>
      <Links
        items={[
          { href: at('/dashboard/learning'), title: 'Start a course', text: 'Short lessons and quizzes, with a certificate at the end of the course.' },
          { href: at('/osce-practice'), title: 'Practise an OSCE station', text: 'Eight minutes, one dizzy patient and a mark sheet.' },
          { href: at('/webinars'), title: 'See the live webinars', text: 'Small groups, taught by consultants through real cases.' },
        ]}
      />
      <Action href={at('/dashboard')} label="Open your dashboard" />
      <Words isQuiet>
        Your name goes on your certificates. If it needs changing, you can do that in <TextLink href={at('/dashboard/settings')}>Settings</TextLink>.
      </Words>
    </>
  ),
});

export const passwordResetEmail = ({ name, url }: Person & { url: string }): Email => ({
  subject: 'Choose a new MedUni password',
  preview: 'The link works once, for one hour.',
  body: (
    <>
      <Title>Choose a new password</Title>
      <Hello name={name} />
      <Words>Someone asked to reset the password for your account. If it was you, choose a new one here:</Words>
      <Action href={url} label="Choose a new password" />
      <Words isQuiet>The link works once, for one hour. If it was not you, ignore this email. Your password stays the same.</Words>
    </>
  ),
});

export const passwordChangedEmail = ({ name, changedAt }: Person & { changedAt: string }): Email => ({
  subject: 'Your MedUni password was changed',
  preview: 'If this was you, there is nothing to do.',
  body: (
    <>
      <Title>Your password was changed</Title>
      <Hello name={name} />
      <Words>
        The password for your account was changed on {dayOf(changedAt)} at {clock(changedAt)}, UK time. If that was you, there is nothing to do.
      </Words>
      <Words>
        If it was not you, <TextLink href={at('/reset-password')}>reset your password now</TextLink>, then email us so that we can check your account.
      </Words>
    </>
  ),
});

export interface PaidFor {
  invoiceNumber: number;
  amountPence: number;
}

export const ticketEmail = ({ name, finishUrl, session, order, paid, isLate = false }: Newcomer & { session: Session; order: string; paid?: PaidFor | null; isLate?: boolean }): Email => ({
  subject: paid ? `Your ticket: ${session.title}` : `You are invited: ${session.title}`,
  preview: isLate ? 'Your replay is ready to watch.' : whenOf(session),
  body: (
    <>
      <Title>{paid ? 'You have a place' : 'You are invited'}</Title>
      <Hello name={name} />
      <Words>{paid ? 'Thank you for booking. This is your ticket, and your invoice is attached.' : 'MedUni has given you a free ticket for this session. There is nothing to pay.'}</Words>
      {ticketOf(session, order)}
      {paid ? (
        <Facts
          hasTotal
          rows={[
            ['Invoice', formatInvoiceNumber(paid.invoiceNumber)],
            ['Paid by card', formatPounds(paid.amountPence)],
          ]}
        />
      ) : null}
      {finishUrl ? <Words>We have made you a free account with this email, so that you can {isLate ? 'watch the replay' : 'join on the day and watch the replay'}. All that is left is to choose a password.</Words> : null}
      <Action href={finishUrl ?? at(`/dashboard/webinars/${session.slug}`)} label={finishUrl ? 'Choose a password' : isLate ? 'Watch the replay' : 'Open your session'} />
      {isLate ? null : (
        <Words>
          The join button opens 15 minutes before the start. {session.scheduledAt ? 'Open the attached calendar file to add the date to your diary.' : 'We will email you when the date is set.'} If you cannot make it, the replay is included.
        </Words>
      )}
      {paid ? (
        <Words isQuiet>
          Changed your mind? You can cancel within 14 days, or up to 48 hours before the session. <TextLink href={at('/terms#refunds')}>How refunds work</TextLink>.
        </Words>
      ) : finishUrl ? (
        <Words isQuiet>Not expecting this? Reply to this email and we will delete your details.</Words>
      ) : null}
    </>
  ),
});

export const courseEmail = ({ name, finishUrl, course, facts, slug, hasCertificate, paid }: Newcomer & { course: string; facts: string; slug: string; hasCertificate: boolean; paid?: PaidFor | null }): Email => ({
  subject: paid ? `Your course: ${course}` : `You are invited: ${course}`,
  preview: 'It is ready for you to start.',
  body: (
    <>
      <Title>{paid ? 'The course is yours' : 'You are invited'}</Title>
      <Hello name={name} />
      <Words>{paid ? 'Thank you for buying this course. Your invoice is attached.' : 'MedUni has given you this course for free. There is nothing to pay.'}</Words>
      <Facts
        hasTotal={Boolean(paid)}
        rows={[
          ['Course', course],
          ...(facts ? [['Inside', facts] as [string, string]] : []),
          ...(paid
            ? ([
                ['Invoice', formatInvoiceNumber(paid.invoiceNumber)],
                ['Paid by card', formatPounds(paid.amountPence)],
              ] as [string, string][])
            : []),
        ]}
      />
      {finishUrl ? <Words>We have made you a free account with this email, so that your place is saved as you go. All that is left is to choose a password.</Words> : null}
      <Action href={finishUrl ?? at(`/dashboard/learning/course/${slug}`)} label={finishUrl ? 'Choose a password' : 'Open the course'} />
      {hasCertificate ? <Words>Finish every module and pass the final quiz to earn your certificate.</Words> : null}
      {paid ? (
        <Words isQuiet>
          Changed your mind? You can cancel within 14 days. <TextLink href={at('/terms#refunds')}>How refunds work</TextLink>.
        </Words>
      ) : finishUrl ? (
        <Words isQuiet>Not expecting this? Reply to this email and we will delete your details.</Words>
      ) : null}
    </>
  ),
});

export const reminderEmail = ({ name, finishUrl, session, order, isSoon }: Newcomer & { session: Session; order: string; isSoon: boolean }): Email => ({
  subject: isSoon ? `Starting soon: ${session.title}` : `Tomorrow: ${session.title}`,
  preview: whenOf(session),
  reason: 'You get this because you have a ticket. You can turn reminders off in Settings.',
  body: (
    <>
      <Title>{isSoon ? 'Your session starts soon' : 'Your session is tomorrow'}</Title>
      <Hello name={name} />
      <Words>{isSoon ? 'Time to find a quiet spot, your headphones and something to write on.' : 'Here is your ticket again, so you have everything in one place.'}</Words>
      {ticketOf(session, order)}
      <Open finishUrl={finishUrl} path={`/dashboard/webinars/${session.slug}`} label={isSoon ? 'Go to your session' : 'Open your session'} />
      <Words>The join button opens 15 minutes before the start.{isSoon ? '' : ' If you have not used Zoom on this device before, install it today.'}</Words>
    </>
  ),
});

export const movedEmail = ({ name, finishUrl, session, order, before, isPaid }: Newcomer & { session: Session; order: string; before: string | null; isPaid: boolean }): Email => ({
  subject: `New date: ${session.title}`,
  preview: `Now ${whenOf(session)}`,
  body: (
    <>
      <Title>{before ? 'Your session has moved' : 'Your session has a date'}</Title>
      <Hello name={name} />
      <Words>
        {before ? `We have had to move this session from ${dayOf(before)} at ${clock(before)}. Your ticket still works, and this is the new date:` : 'This is the date for the session you booked:'}
      </Words>
      {ticketOf(session, order)}
      <Open finishUrl={finishUrl} path={`/dashboard/webinars/${session.slug}`} label="Open your session" />
      <Words>
        Open the attached calendar file to update your diary. {isPaid ? 'If the new date does not work for you, reply to this email and we will refund you in full. Or keep your ticket and watch the replay.' : 'If you cannot make it, the replay is included.'}
      </Words>
      {before ? <Words>We are sorry for the change.</Words> : null}
    </>
  ),
});

export const cancelledEmail = ({ name, session, isPaid }: Person & { session: Session; isPaid: boolean }): Email => ({
  subject: `Cancelled: ${session.title}`,
  preview: isPaid ? 'We will refund you in full.' : 'This session will not go ahead.',
  body: (
    <>
      <Title>This session is cancelled</Title>
      <Hello name={name} />
      <Words>{session.title} will not go ahead{session.scheduledAt ? ` on ${dayOf(session.scheduledAt)}` : ''}. We are sorry, especially if you had set the time aside.</Words>
      {isPaid ? <Words>We will refund you in full to the card you used. We will email you when it is on its way, so you do not need to do anything.</Words> : null}
      <Action href={at('/webinars')} label="See other sessions" />
    </>
  ),
});

export const refundEmail = ({ name, kind = 'webinar', description, amountPence, isFull, invoiceNumber }: Person & { kind?: 'webinar' | 'course'; description: string; amountPence: number; isFull: boolean; invoiceNumber: number | null }): Email => ({
  subject: `Your refund: ${description}`,
  preview: `${formatPounds(amountPence)} is on its way to your card.`,
  body: (
    <>
      <Title>Your refund is on its way</Title>
      <Hello name={name} />
      <Words>We have refunded you to the card you paid with. Banks usually take 5 to 10 working days to show it.</Words>
      <Facts
        hasTotal
        rows={[
          ['For', description],
          ...(invoiceNumber ? [['Invoice', formatInvoiceNumber(invoiceNumber)] as [string, string]] : []),
          ['Refunded', formatPounds(amountPence)],
        ]}
      />
      {isFull ? <Words>{kind === 'course' ? 'The course is closed again' : 'Your ticket no longer works'}, because it has been refunded in full.</Words> : <Words>This is part of what you paid, so your {kind === 'course' ? 'course stays open' : 'ticket still works'}.</Words>}
    </>
  ),
});

export const replayEmail = ({ name, finishUrl, session }: Newcomer & { session: Session }): Email => ({
  subject: `Replay ready: ${session.title}`,
  preview: 'Watch it whenever suits you.',
  body: (
    <>
      <Title>Your replay is ready</Title>
      <Hello name={name} />
      <Words>
        You can now watch {session.title}, with {session.expert}. It is included in your ticket, and you can go back to it as often as you like.
      </Words>
      <Open finishUrl={finishUrl} path={`/dashboard/webinars/${session.slug}/replay`} label="Watch the replay" />
    </>
  ),
});

export const courseStartedEmail = ({ name, course, slug, total, next, hasFinalQuiz }: Person & { course: string; slug: string; total: number; next: string | null; hasFinalQuiz: boolean }): Email => ({
  subject: `You have started ${course}`,
  preview: `One lesson done, ${total - 1} to go.`,
  body: (
    <>
      <Title>One lesson done</Title>
      <Hello name={name} />
      <Words>
        You have started {course}. It has {total} lessons, and your place is saved, so you can stop and come back at any time.
      </Words>
      {next ? <Facts rows={[['Next lesson', next]]} /> : null}
      <Action href={at(`/dashboard/learning/course/${slug}`)} label="Carry on" />
      {hasFinalQuiz ? <Words isQuiet>Finish every module and pass the final quiz to earn your certificate.</Words> : null}
    </>
  ),
});

export const finalQuizEmail = ({ name, course, slug, questions, passPercent }: Person & { course: string; slug: string; questions: number; passPercent: number }): Email => ({
  subject: `The final quiz for ${course} is open`,
  preview: 'Pass it to earn your certificate.',
  body: (
    <>
      <Title>One quiz to go</Title>
      <Hello name={name} />
      <Words>Well done. You have finished every module of {course}, so its final quiz is open. Pass it and your certificate is ready straight away.</Words>
      <Facts
        rows={[
          ['Questions', String(questions)],
          ['To pass', `${passPercent}%`],
        ]}
      />
      <Action href={at(`/dashboard/learning/course/${slug}/final-quiz`)} label="Take the final quiz" />
      <Words isQuiet>There is no time limit, and you can take it again if you do not pass the first time.</Words>
    </>
  ),
});

export const certificateEmail = ({ name, course, slug }: Person & { course: string; slug: string }): Email => ({
  subject: `Your certificate: ${course}`,
  preview: 'Download it as a PDF, or share the link.',
  body: (
    <>
      <Title>You have earned your certificate</Title>
      <Hello name={name} />
      <Words>Congratulations. You have finished {course} and passed the final quiz, and your certificate is ready.</Words>
      <Action href={at(`/dashboard/learning/certificate/${slug}`)} label="See your certificate" />
      <Words>
        You can download it as a PDF or share a link. All of yours are in <TextLink href={at('/dashboard/certificates')}>Certificates</TextLink>.
      </Words>
    </>
  ),
});

/** For the team. It is a record, so it has no greeting. */
export const enquiryEmail = ({ name, email, about, message }: { name: string; email: string; about: string; message: string }): Email => ({
  subject: `Website enquiry, ${about}: ${name}`,
  preview: message.slice(0, 120),
  reason: 'Sent by the contact form. Reply to this email to answer them.',
  body: (
    <>
      <Title>New enquiry</Title>
      <Facts
        rows={[
          ['From', name],
          ['Email', email],
          ['About', about],
        ]}
      />
      <Quote text={message} />
    </>
  ),
});

/** Holds nothing the sender typed. Otherwise anyone could use the form to send their own words to a stranger. */
export const enquiryReceivedEmail = (): Email => ({
  subject: 'We have your message',
  preview: 'A person will read it and reply by email.',
  body: (
    <>
      <Title>We have your message</Title>
      <Words>Thank you for writing to MedUni. A person on our team will read your message and reply by email.</Words>
      <Words>
        In the meantime, our <TextLink href={at('/faq')}>questions and answers</TextLink> may already cover it.
      </Words>
      <Words isQuiet>If you did not write to us, someone may have typed your address by mistake. You can ignore this email.</Words>
    </>
  ),
});

export interface News {
  kind: 'webinar' | 'course' | 'module' | 'lesson' | 'content' | 'case study';
  title: string;
  description?: string;
  link: string;
  label: string;
}

const NEWS_WORDS: Record<News['kind'], [title: string, text: string]> = {
  webinar: ['A new live webinar', 'We have added a session you can book:'],
  course: ['A new course', 'We have added a course:'],
  module: ['A new module', 'We have added a module to your courses:'],
  lesson: ['A new lesson', 'We have added a lesson to your courses:'],
  content: ['New this week', 'We have added something to your weekly materials:'],
  'case study': ['A new case study', 'We have added a patient for you to work through:'],
};

export const newsEmail = ({ name, news, unsubscribeUrl }: Person & { news: News; unsubscribeUrl: string }): Email => ({
  subject: `${NEWS_WORDS[news.kind][0]}: ${news.title}`,
  preview: news.description || NEWS_WORDS[news.kind][1],
  unsubscribeUrl,
  reason: 'You get this because you asked for news from MedUni.',
  body: (
    <>
      <Title>{NEWS_WORDS[news.kind][0]}</Title>
      <Hello name={name} />
      <Words>{NEWS_WORDS[news.kind][1]}</Words>
      <Links items={[{ href: at(news.link), title: news.title, text: news.description ?? '' }]} />
      <Action href={at(news.link)} label={news.label} />
    </>
  ),
});
