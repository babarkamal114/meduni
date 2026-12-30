import type { FaqItem } from './faq-section';

export const accessFaqs = (pricingDescription: string): FaqItem[] => [
  { question: 'How much do webinars cost?', answer: pricingDescription },
  {
    question: 'Can I watch a webinar after it has finished?',
    answer:
      'Yes. Replay access comes with your ticket. You can stream the recording from your dashboard, under Webinars, and the materials stay there too.',
  },
  {
    question: 'Do I get a CPD certificate?',
    answer:
      'Where a session is eligible, yes. Your certificate appears on the Certificates page of your dashboard once you have completed it.',
  },
  {
    question: 'Where do I find what I have bought?',
    answer:
      'Everything is in your dashboard. Upcoming sessions are under Webinars and My Tickets, replays are in the webinar library, and modules are under My Learning.',
  },
];

export const generalFaqs: FaqItem[] = [
  {
    question: 'Do I need an account to join?',
    answer: 'Not to buy a ticket. Pay with your name, email and card, and we set up a free account for you. Choose a password from the email we send, and your ticket, replay and certificates are all in one place.',
  },
  {
    question: 'How are live sessions run?',
    answer: 'Live sessions run on Zoom in small groups, so there is time for questions and discussion.',
  },
  {
    question: 'Can I join from outside the UK?',
    answer: 'Yes. Students join from the UK, the Middle East and beyond. Session times are shown in UK time.',
  },
  {
    question: 'Do you offer group rates?',
    answer: 'Yes. University groups, societies and organised student cohorts can email us for a discounted rate.',
  },
  {
    question: 'Can I teach with MedUni?',
    answer:
      'We welcome enquiries from clinicians and faculty. Send us your clinical background, GMC number, teaching interests and the topics you would like to cover.',
  },
];
