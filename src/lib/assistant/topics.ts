import { siteConfig } from '@/config/site';

export interface Topic {
  /** How a person would ask it. Shown as a suggestion. */
  question: string;
  /** Words or phrases that point here. Longer phrases count for more. */
  words: string[];
  /** Links use [text](/path). */
  answer: string;
}

const email = `[${siteConfig.contactEmail}](mailto:${siteConfig.contactEmail})`;

/** What the assistant knows about how MedUni works. Keep it in step with the terms page. */
export const TOPICS: Topic[] = [
  {
    question: 'How do refunds work?',
    words: ['refund', 'refunds', 'money back', 'cancel', 'cancel my ticket', 'cancelled', 'cancellation', 'cooling off', 'changed my mind'],
    answer: `You can cancel within 14 days of buying and get your money back. After that, you can still have a full refund on a live webinar if you ask at least 48 hours before it starts. If we cancel a session, we refund you in full.\n\nTo ask for one, email ${email} with your name, the webinar and the email on your account. The full rules are in our [terms](/terms#refunds).`,
  },
  {
    question: 'I cannot sign in',
    words: ['login', 'log in', 'logging in', 'sign in', 'signing in', 'password', 'forgot', 'forgotten', 'reset', 'locked out'],
    answer: `Try [signing in](/sign-in) with the email you used to join. Once your password is right, we email you a six-digit code to finish. It works for 10 minutes. If you have forgotten your password, [reset it](/reset-password) and we will email you a link. It works once, for one hour.\n\nBought a ticket without an account? Use the “Choose a password” button in your ticket email first.\n\nStill stuck? Email ${email}.`,
  },
  {
    question: 'I did not get my code by email',
    words: ['confirmation email', 'verify', 'verification', 'code', 'six digit', 'confirm my email', 'no email', 'did not get', "didn't get", 'not received', 'spam folder', 'activation'],
    answer: `We send a six-digit code when you sign up and each time you sign in. Look in your spam folder first, as university inboxes can be strict. If it is not there after a few minutes, [sign in](/sign-in) again to get a new one. Only the newest code works.`,
  },
  {
    question: 'How do I create an account?',
    words: ['account', 'create account', 'sign up', 'signup', 'register', 'registration', 'join meduni'],
    answer: `[Create a free account](/sign-up) with your name, email and a password. Use your real name, because it goes on your certificates. An account opens every case study and free course, and keeps your tickets and replays in one place.\n\nIf you buy a ticket first, we make the account for you.`,
  },
  {
    question: 'How much do webinars cost?',
    words: ['price', 'prices', 'pricing', 'cost', 'costs', 'how much', 'fee', 'fees', 'subscription', 'cheap', 'expensive', 'discount'],
    answer: `You pay per webinar, with no subscription. Each ticket covers the live session and the replay. Case studies are free with an account, and each [course](/courses) shows whether it is free or what it costs. See [pricing](/pricing), or the price on each [webinar](/webinars).`,
  },
  {
    question: 'How do I pay?',
    words: ['pay', 'payment', 'card', 'stripe', 'receipt', 'invoice', 'charged', 'declined', 'checkout'],
    answer: `Open the webinar and choose “Get a ticket”, or open a paid course and choose “Buy this course”. You do not need an account first. Give your name, email and card, and we make a free account for you. Then choose a password from the email we send. You pay by card through Stripe, so we never see your full card number. Please do not type card details here. We email your ticket and invoice, and you can download the invoice from [your tickets](/dashboard/tickets).\n\nIf you were charged and cannot see your ticket, email ${email}.`,
  },
  {
    question: 'How do I join a live session?',
    words: ['zoom', 'join a webinar', 'join a live', 'join the session', 'join my', 'joining link', 'meeting link', 'live session', 'attend'],
    answer: `Live sessions run on Zoom. Once you have a ticket, open the webinar in [your dashboard](/dashboard/webinars). The join button opens 15 minutes before the start.`,
  },
  {
    question: 'Can I watch a replay?',
    words: ['replay', 'replays', 'recording', 'recorded', 'watch later', 'watch again', 'missed', 'catch up'],
    answer: `Yes. Your ticket includes the replay. When the recording is ready it appears in [your dashboard](/dashboard/webinars), under Webinars.`,
  },
  {
    question: 'What time are the sessions?',
    words: ['time zone', 'timezone', 'uk time', 'what time', 'time in', 'time is', 'abroad', 'outside the uk', 'overseas', 'international', 'my country'],
    answer: `Session times are shown in UK time. You can join from anywhere, and the replay is there if the time does not suit you. The dates are on the [webinars page](/webinars).`,
  },
  {
    question: 'Do I get a certificate?',
    words: ['certificate', 'certificates', 'cpd', 'cpd points', 'accredited', 'accreditation', 'proof of attendance'],
    answer: `Yes, for each course that ends with a final quiz. Finish every module, then pass the final quiz, and it is ready straight away. You can download it as a PDF or share a link from [Certificates](/dashboard/certificates). CPD applies only where we say a session is eligible, so check with your medical school or employer whether they accept it.`,
  },
  {
    question: 'Why is my lesson locked?',
    words: ['locked', 'lock', 'unlock', 'next lesson', 'cannot open', "can't open", 'padlock'],
    answer: `If the course has a price, buy it first. Otherwise, finish the lesson before it and the next one opens. If the one before is a quiz, you need to pass it, and you can take it as many times as you like. Open [your learning](/dashboard/learning) to see where you are up to.`,
  },
  {
    question: 'Why is my quiz locked for 24 hours?',
    words: ['quiz locked', 'quiz lock', 'locked quiz', '24 hours', 'quiz blocked', 'blocked', 'left the tab', 'leave the tab', 'left the quiz', 'quiz warning', 'screenshot'],
    answer: `Quizzes ask you to stay on the page. The first time you go to another tab or app you get a warning. The second time, that quiz locks for 24 hours. Your other quizzes and lessons stay open.\n\nIf it was a mistake, such as a phone call, email ${email} and the team can open it sooner.`,
  },
  {
    question: 'Are the courses free?',
    words: ['free', 'free course', 'free courses', 'is it free', 'courses free'],
    answer: `Some are. Each [course](/courses) shows its price or says that it is free, and every case study is free with an account. You pay for a course once, with no subscription. The [OSCE station](/osce-practice), [3D anatomy](/anatomy) and [guides](/guides) are open to everyone.`,
  },
  {
    question: 'How does MedUni work?',
    words: ['how does meduni work', 'how does it work', 'how it works', 'what is meduni', 'what do you do', 'what do you offer', 'who are you', 'about meduni', 'get started', 'getting started'],
    answer: `MedUni teaches clinical medicine to medical students. You can:\n\n- join small-group [live webinars](/webinars), or watch the replay\n- work through [courses and case studies](/courses)\n- practise an [OSCE station](/osce-practice) against the clock\n- explore the heart, eye, inner ear and lungs in [3D](/anatomy)\n\nIt starts with a [free account](/sign-up).`,
  },
  {
    question: 'Do you offer group bookings?',
    words: ['group', 'group booking', 'group rate', 'society', 'societies', 'cohort', 'bulk', 'university group', 'medical school'],
    answer: `Yes. Societies, university groups and cohorts get a discounted rate. Tell us your topic and group size on the [group bookings page](/group-bookings).`,
  },
  {
    question: 'Can I teach with MedUni?',
    words: ['teach', 'teach with', 'teaching', 'become a speaker', 'speaker', 'faculty', 'lecturer', 'host a webinar'],
    answer: `We would like to hear from you. Send us your clinical background, GMC number and the topics you want to cover from the [teaching page](/teach).`,
  },
  {
    question: 'How do I practise for OSCEs?',
    words: ['osce', 'osces', 'osce practice', 'station', 'mark sheet', 'exam practice', 'mock'],
    answer: `Try the free [vertigo OSCE station](/osce-practice). It has an eight-minute timer and a ten-point mark sheet. Then read [how to use eight minutes in a station](/guides/osce-station-timing), or see [where students lose marks](/exam-success).`,
  },
  {
    question: 'How do I delete my account?',
    words: ['delete my account', 'close my account', 'delete account', 'my data', 'download my data', 'privacy', 'gdpr', 'personal information', 'unsubscribe', 'stop emails'],
    answer: `You can download your data and change your email choices in [Settings](/dashboard/settings). To close your account, email ${email}. Our [privacy policy](/privacy) explains what we keep and why.`,
  },
  {
    question: 'How do I contact a person?',
    words: ['contact', 'support', 'talk to a person', 'talk to someone', 'human', 'real person', 'speak to', 'phone', 'call you', 'complaint', 'complain', 'help me', 'email you'],
    answer: `Email ${email}, or use the [contact form](/contact). The team replies by email.`,
  },
];

export interface Place {
  href: string;
  title: string;
  about: string;
}

export const PUBLIC_PLACES: Place[] = [
  { href: '/', title: 'Home', about: 'start page' },
  { href: '/webinars', title: 'Webinars', about: 'every live session and replay' },
  { href: '/courses', title: 'Courses and case studies', about: 'courses and free patient cases' },
  { href: '/guides', title: 'Study guides', about: 'OSCE technique and clinical skills' },
  { href: '/osce-practice', title: 'OSCE station: dizziness and vertigo', about: 'eight minutes, with a ten-point mark sheet' },
  { href: '/anatomy', title: '3D anatomy', about: 'models you can slice and turn' },
  { href: '/anatomy/heart', title: 'Heart anatomy in 3D', about: 'chambers, great vessels, coronary arteries, cardiac' },
  { href: '/anatomy/inner-ear', title: 'Inner ear anatomy in 3D', about: 'semicircular canals, cochlea, vertigo, vestibular' },
  { href: '/anatomy/eye', title: 'Eye anatomy in 3D', about: 'cornea, iris, pupil, lens, retina, macula, optic nerve, eye muscles, vision, ophthalmology' },
  { href: '/anatomy/lungs', title: 'Lung and airway anatomy in 3D', about: 'trachea, bronchi, lobes, respiratory, breathing' },
  { href: '/exam-success', title: 'Exam success', about: 'where students lose marks, revision' },
  { href: '/how-we-teach', title: 'How we teach', about: 'one topic from anatomy to OSCE, using vertigo' },
  { href: '/pricing', title: 'Pricing', about: 'what a ticket costs' },
  { href: '/group-bookings', title: 'Group bookings', about: 'societies and universities' },
  { href: '/teach', title: 'Teach with us', about: 'for clinicians' },
  { href: '/about', title: 'About MedUni', about: 'who we are' },
  { href: '/faq', title: 'Questions and answers', about: 'common questions' },
  { href: '/contact', title: 'Contact', about: 'send the team a message' },
  { href: '/terms', title: 'Terms', about: 'refunds and rules' },
  { href: '/terms#refunds', title: 'Refund rules', about: 'cancelling and money back' },
  { href: '/privacy', title: 'Privacy policy', about: 'what we know about you' },
  { href: '/cookies', title: 'Cookies', about: 'what we store' },
  { href: '/sign-in', title: 'Sign in', about: 'for members' },
  { href: '/sign-up', title: 'Create an account', about: 'free' },
  { href: '/reset-password', title: 'Reset your password', about: 'forgotten password' },
];

export const MEMBER_PLACES: Place[] = [
  { href: '/dashboard', title: 'Your dashboard', about: 'overview' },
  { href: '/dashboard/learning', title: 'Your learning', about: 'courses, cases and weekly materials' },
  { href: '/dashboard/webinars', title: 'Your webinars', about: 'join live sessions and watch replays' },
  { href: '/dashboard/tickets', title: 'My tickets', about: 'what you have bought' },
  { href: '/dashboard/certificates', title: 'Certificates', about: 'download and share' },
  { href: '/dashboard/settings', title: 'Settings', about: 'name, emails and your data' },
];
