import type { Metadata } from 'next';
import Link from 'next/link';
import { CompanyDetails, LegalPage, type LegalSection } from '@/components/marketing/legal-page';
import { siteConfig } from '@/config/site';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = genMetadata({
  title: 'Terms',
  description: 'The terms for using MedUni: accounts, tickets, refunds, replays, certificates and medical content.',
  type: 'website',
  url: '/terms',
});

const email = <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a>;

const SECTIONS: LegalSection[] = [
  {
    id: 'who',
    title: 'Who these terms are with',
    body: (
      <>
        <p>These terms are an agreement between you and the company below, which runs MedUni. You agree to them when you create an account, or buy a ticket or a course.</p>
        <CompanyDetails />
      </>
    ),
  },
  {
    id: 'medical',
    title: 'This is teaching, not medical advice',
    body: (
      <>
        <p>
          <strong>MedUni is for learning. Do not use it to diagnose or treat anyone, including yourself.</strong> Follow your own training, supervision, local protocols and current national guidance when you look after patients.
        </p>
        <p>If you are worried about your own health, speak to a doctor, or call 111 in the UK. In an emergency, call 999.</p>
        <p>Medicine changes. We take care over our material, but some of it may be out of date by the time you see it.</p>
      </>
    ),
  },
  {
    id: 'account',
    title: 'Your account',
    body: (
      <ul>
        <li>Give your real name and email. Your name goes on your certificates.</li>
        <li>If you buy a ticket or a course without an account, we make a free one with the name and email you give us.</li>
        <li>Keep your password to yourself. The account is for you alone.</li>
        <li>You must be 18 or over to buy a ticket.</li>
        <li>You can ask us to close your account at any time by emailing {email}.</li>
        <li>We may suspend or close an account that breaks these terms. Unless it is serious, we will tell you first and give you a chance to put it right.</li>
      </ul>
    ),
  },
  {
    id: 'tickets',
    title: 'Tickets and prices',
    body: (
      <>
        <p>Prices are in pounds and shown before you pay. Stripe takes the payment. Our agreement for that ticket starts when we confirm your purchase.</p>
        <p>A ticket covers one person, for the live session and its replay. Live sessions run on Zoom, so you need a working internet connection and a device that can run it. Session times are UK time.</p>
        <p>Case studies are free with an account. Some courses are free too, and each course page shows its price. You pay for a course once. It covers one person and there is no subscription. If a free course becomes a paid one, anyone who has already started it keeps it for free.</p>
      </>
    ),
  },
  {
    id: 'refunds',
    title: 'Refunds and cancelling',
    body: (
      <>
        <h3>Your right to cancel</h3>
        <p>You can cancel within 14 days of buying, without giving a reason, and get your money back.</p>
        <h3>Courses</h3>
        <p>If we refund a course, it closes again on your account. You keep any certificates you have earned.</p>
        <h3>Live webinars</h3>
        <p>After those 14 days, you can still have a full refund if you ask at least 48 hours before the session starts.</p>
        <h3>If we change something</h3>
        <p>If we cancel a session, we refund you in full. If we move it to another date or change it in a way that matters, you can choose a refund instead.</p>
        <h3>If something is wrong</h3>
        <p>If a session, replay or course is not as described or does not work, tell us. You have legal rights to have it put right or to get some or all of your money back, and nothing in these terms takes them away.</p>
        <h3>How to ask</h3>
        <p>
          Email {email} or use the <Link href="/contact">contact form</Link> with your name, the webinar or course and the email on your account. We pay refunds to the card you used, within 14 days of agreeing to them.
        </p>
      </>
    ),
  },
  {
    id: 'replays',
    title: 'Replays',
    body: (
      <>
        <p>We record live sessions and add the replay to your dashboard when it is ready. If a recording fails, we will tell you and offer another session or a refund.</p>
        <p>Replays stay available for as long as we run them on the site. If we need to remove one you paid for, we will give you reasonable notice so that you can watch it first.</p>
      </>
    ),
  },
  {
    id: 'certificates',
    title: 'Certificates',
    body: (
      <>
        <p>A certificate shows that you finished a course and passed its final quiz, or attended a session. It is not a medical qualification, a licence to practise or proof of competence.</p>
        <p>CPD applies only where we say a session is eligible. Check with your medical school, employer or professional body whether they accept it.</p>
        <p>We may withdraw a certificate that was gained dishonestly.</p>
      </>
    ),
  },
  {
    id: 'use',
    title: 'Using our material',
    body: (
      <>
        <p>The videos, lessons, models, notes and quizzes belong to us or to the people who made them for us. You may use them for your own study, and print or save the notes we offer for download.</p>
        <p>Please do not:</p>
        <ul>
          <li>record, copy, share or sell sessions, replays or lessons</li>
          <li>copy, photograph or share quiz questions, or leave a quiz to look up the answers. A quiz locks for 24 hours if you leave it twice</li>
          <li>share your account or your joining links</li>
          <li>post or say anything that could identify a real patient</li>
          <li>harass other people, or disrupt a session</li>
          <li>try to break, overload or get around the security of the site</li>
        </ul>
      </>
    ),
  },
  {
    id: 'liability',
    title: 'What we are responsible for',
    body: (
      <>
        <p>
          We are responsible for loss or damage that is a foreseeable result of us breaking these terms or not using reasonable care. We are not responsible for loss that was not foreseeable, or for losses to a business.
        </p>
        <p>
          Nothing in these terms limits our responsibility for death or personal injury caused by our negligence, for fraud, for your legal rights as a consumer, or for anything else the law does not allow us to limit.
        </p>
        <p>We work to keep the site running, but it may sometimes be unavailable for maintenance or for reasons outside our control.</p>
      </>
    ),
  },
  {
    id: 'law',
    title: 'Complaints and the law',
    body: (
      <>
        <p>If something has gone wrong, email {email} first and we will try to sort it out.</p>
        <p>These terms follow the law of England and Wales. If you are a consumer living in Scotland or Northern Ireland, you can also bring a claim in your own courts, and you keep the protections of the law where you live.</p>
      </>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to these terms',
    body: <p>We may update these terms, and will change the date at the top when we do. If a change affects you in a way that matters, we will email you before it starts. A ticket you have already bought stays under the terms you bought it on.</p>,
  },
];

export default function TermsPage(): React.ReactElement {
  return (
    <LegalPage
      title="Terms"
      updated="30 December 2026"
      short={[
        'MedUni is for learning. It is not medical advice.',
        'You can cancel a ticket within 14 days, or up to 48 hours before a live session.',
        'If we cancel a session, you get your money back.',
        'Your account, tickets and replays are for you alone.',
      ]}
      sections={SECTIONS}
    />
  );
}
