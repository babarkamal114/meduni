import type { Metadata } from 'next';
import Link from 'next/link';
import { CompanyDetails, LegalPage, type LegalSection } from '@/components/marketing/legal-page';
import { siteConfig } from '@/config/site';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = genMetadata({
  title: 'Privacy policy',
  description: 'What MedUni knows about you, why, who else sees it, and how to see, change or delete it.',
  type: 'website',
  url: '/privacy',
});

const email = <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a>;

const SECTIONS: LegalSection[] = [
  {
    id: 'who',
    title: 'Who we are',
    body: (
      <>
        <p>MedUni is run by the company below. It decides how your personal information is used, which makes it the “controller” in data protection law.</p>
        <CompanyDetails />
      </>
    ),
  },
  {
    id: 'what',
    title: 'What we collect, and why',
    body: (
      <>
        <p>We only collect what we need to run the site. The law asks us to give a reason, called a lawful basis, for each use.</p>
        <div className="legal-table">
          <table>
            <thead>
              <tr>
                <th scope="col">What</th>
                <th scope="col">Why</th>
                <th scope="col">Lawful basis</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Your name, email and password</th>
                <td>To create your account, sign you in and put your name on certificates. Your password is stored scrambled, so we cannot read it.</td>
                <td>Contract</td>
              </tr>
              <tr>
                <th scope="row">Your email, if we invite you</th>
                <td>To send you a free place on a webinar or course. We make an account for it, which you finish by choosing a password. If you do not want it, tell us and we will delete it.</td>
                <td>Legitimate interests: offering places to people we would like to teach</td>
              </tr>
              <tr>
                <th scope="row">Tickets and payments</th>
                <td>To give you what you paid for, and to handle refunds. Stripe takes your card details. We see the amount, the date and a payment reference, never your full card number.</td>
                <td>Contract, and legal obligation for our accounts</td>
              </tr>
              <tr>
                <th scope="row">Lessons finished, quiz scores and certificates</th>
                <td>To show your progress, open the next lesson and award certificates.</td>
                <td>Contract</td>
              </tr>
              <tr>
                <th scope="row">Leaving a quiz</th>
                <td>If you go to another tab or app during a quiz, we record when, to give a warning or lock that quiz for 24 hours. We cannot see what you opened. Our team can unlock it if you ask.</td>
                <td>Legitimate interests: fair quizzes and certificates that mean something</td>
              </tr>
              <tr>
                <th scope="row">Live sessions</th>
                <td>Sessions run on Zoom and are recorded for the replay. If you speak, write in the chat or turn your camera on, that may be in the recording.</td>
                <td>Legitimate interests: teaching live, and giving ticket holders the replay</td>
              </tr>
              <tr>
                <th scope="row">Messages you send us</th>
                <td>To answer you.</td>
                <td>Legitimate interests: replying to people who contact us</td>
              </tr>
              <tr>
                <th scope="row">Questions to the assistant</th>
                <td>To answer you. When AI answers are on, your question goes to OpenAI with the last few messages, the page you are on and, if you are signed in, your tickets and progress. We leave out your name and email. We do not keep the chat, and it clears when you close the tab.</td>
                <td>Legitimate interests: helping people quickly</td>
              </tr>
              <tr>
                <th scope="row">Your choice about news emails</th>
                <td>To send news about webinars and courses to people who want it. Every one has an unsubscribe link.</td>
                <td>Consent</td>
              </tr>
              <tr>
                <th scope="row">Technical records, such as your IP address</th>
                <td>To keep the site working and stop spam and misuse. We count how often things such as signing in are tried from one address, in a scrambled form, for a day at most.</td>
                <td>Legitimate interests: keeping the site secure</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>You have to give us a name and email to have an account. Everything else is up to you.</p>
        <p>Please do not put details about real patients in the assistant, the chat, a message or a live session.</p>
      </>
    ),
  },
  {
    id: 'share',
    title: 'Who else sees it',
    body: (
      <>
        <p>We do not sell your information. These companies process it for us, or provide part of the service:</p>
        <ul>
          <li>
            <strong>Supabase</strong> holds our database, sign-in and some uploaded files.
          </li>
          <li>
            <strong>Stripe</strong> takes payments. <a href="https://stripe.com/gb/privacy">Stripe’s privacy policy</a>
          </li>
          <li>
            <strong>Zoom</strong> runs live sessions. <a href="https://www.zoom.com/en/trust/privacy/">Zoom’s privacy information</a>
          </li>
          <li>
            <strong>Microsoft</strong> sends our emails, such as codes, tickets and invoices, from a Microsoft 365 mailbox.
          </li>
          <li>
            <strong>Resend</strong> sends our news emails, and other emails if Microsoft is not available.
          </li>
          <li>
            <strong>OpenAI</strong> writes the assistant’s AI answers. It does not use them to train its models, and may keep them for up to 30 days to check for misuse.
          </li>
          <li>
            <strong>YouTube and Vimeo</strong> show some lesson videos, but only once you press play.
          </li>
          <li>
            <strong>Cloudflare</strong> stores our lesson videos, webinar replays, pictures and PDFs. It may also check that sign-ups come from a person and not a bot.
          </li>
          <li>
            <strong>Our website host</strong> stores and delivers the site.
          </li>
        </ul>
        <p>We may also share information with our accountants and advisers, or with the authorities where the law requires it.</p>
        <p>Your certificates are private until you share the link or download one. The link and the code printed on the PDF show your name, the course, the date and the certificate number to anyone who has them.</p>
      </>
    ),
  },
  {
    id: 'abroad',
    title: 'Sending information outside the UK',
    body: (
      <p>
        Some of these companies are based, or keep information, outside the UK, including in the United States. When that happens, the transfer has to be covered by UK adequacy regulations or by contract terms approved for the purpose. Email us if you want to know which one applies.
      </p>
    ),
  },
  {
    id: 'keep',
    title: 'How long we keep it',
    body: (
      <ul>
        <li>
          <strong>Your account, progress and certificates:</strong> until you ask us to delete your account.
        </li>
        <li>
          <strong>Payment records:</strong> six years after the end of the financial year they belong to, because tax and company law expect it.
        </li>
        <li>
          <strong>Messages:</strong> until we have dealt with them, and for a reasonable time after in case you come back to us.
        </li>
        <li>
          <strong>A record of emails we sent you:</strong> 90 days. It says which email and when, so that we can help if one does not arrive.
        </li>
        <li>
          <strong>News emails:</strong> until you unsubscribe. We then keep a note of that, so that we do not email you again.
        </li>
        <li>
          <strong>Blocked accounts:</strong> if we remove an account for spam, we may keep a coded fingerprint of its email so it cannot sign up again.
        </li>
      </ul>
    ),
  },
  {
    id: 'rights',
    title: 'Your rights',
    body: (
      <>
        <p>You can ask us to:</p>
        <ul>
          <li>give you a copy of your information</li>
          <li>correct it</li>
          <li>delete it</li>
          <li>limit how we use it, or stop using it where we rely on legitimate interests</li>
          <li>pass it to you or someone else in a format a computer can read</li>
        </ul>
        <p>
          If you said yes to news emails, you can change your mind at any time. In <Link href="/dashboard/settings">Settings</Link> you can change your name and email choices and download your data yourself. For anything else, email {email}. It is free, and we reply within one month.
        </p>
        <p>We do not make decisions about you by computer alone that have a legal or similarly serious effect. Quizzes are marked automatically, and you can always take them again.</p>
      </>
    ),
  },
  {
    id: 'complain',
    title: 'If you are unhappy with us',
    body: (
      <>
        <p>
          Email {email} with “Data complaint” in the subject, or use our <Link href="/contact">contact form</Link>. We will confirm that we have your complaint within 30 days, look into it, and tell you what we found without undue delay.
        </p>
        <p>
          You can also complain to the Information Commissioner’s Office, which oversees data protection in the UK, at <a href="https://ico.org.uk/make-a-complaint/">ico.org.uk/make-a-complaint</a>.
        </p>
      </>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    body: <p>We will change the date at the top when we update this page. If a change matters to you, such as a new use of your information, we will email you first.</p>,
  },
];

export default function PrivacyPage(): React.ReactElement {
  return (
    <LegalPage
      title="Privacy policy"
      updated="30 December 2026"
      short={[
        'We collect what we need to run your account, your learning and your tickets.',
        'We never sell your information or use it for advertising.',
        'We only send news emails if you ask for them.',
        'You can see, change, download or delete your information.',
      ]}
      sections={SECTIONS}
    />
  );
}
