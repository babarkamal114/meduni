/**
 * The address Google should use. It has to match the one the live site ends up on, www included,
 * or Google sees two copies. A missing or local address must never reach a live page.
 */
function siteUrl(): string {
  const set = (process.env.NEXT_PUBLIC_APP_URL ?? '').trim().replace(/\/+$/, '');
  const isLocal = !set || /localhost|127\.0\.0\.1/.test(set);
  return isLocal && process.env.NODE_ENV === 'production' ? 'https://www.meduni.co.uk' : set || 'http://localhost:3000';
}

export const siteConfig = {
  name: 'MedUni',
  description:
    'Live clinical webinars for medical students, taught by NHS consultants through real cases. Small groups, replays, courses and free case studies.',
  url: siteUrl(),
  ogImage: '/og-image.jpg',
  contactEmail: 'info@meduni.co.uk',
  /** Shown in the footer and the legal pages. The law asks for all three on a company's website. */
  company: {
    name: 'MEDUNI LIMITED',
    number: '16594673',
    /** Only set this if the company is registered for VAT. Invoices then show 20% VAT inside the price. */
    vatNumber: process.env.COMPANY_VAT_NUMBER?.trim() || null,
    address: 'Maliks, Llanfarian, Aberystwyth, SY23 4ES, United Kingdom',
  },
  links: {
    twitter: 'https://twitter.com/meduni',
    linkedin: 'https://linkedin.com/company/meduni',
  },
  navLinks: [
    { href: '/webinars', label: 'Webinars' },
    { href: '/courses', label: 'Courses' },
    { href: '/how-we-teach', label: 'How we teach' },
    { href: '/anatomy', label: 'Anatomy' },
    { href: '/osce-practice', label: 'OSCE practice' },
    { href: '/pricing', label: 'Pricing' },
    { href: '/about', label: 'About' },
  ],
  footerLinks: [
    {
      title: 'Learn',
      links: [
        { href: '/webinars', label: 'Webinars' },
        { href: '/courses', label: 'Courses' },
        { href: '/courses#case-studies', label: 'Case studies' },
        { href: '/guides', label: 'Guides' },
        { href: '/how-we-teach', label: 'How we teach' },
        { href: '/exam-success', label: 'Exam success' },
        { href: '/anatomy', label: 'Anatomy' },
        { href: '/osce-practice', label: 'OSCE practice' },
      ],
    },
    {
      title: 'MedUni',
      links: [
        { href: '/about', label: 'About' },
        { href: '/pricing', label: 'Pricing' },
        { href: '/group-bookings', label: 'Group bookings' },
        { href: '/teach', label: 'Teach with us' },
        { href: '/faq', label: 'FAQ' },
        { href: '/contact', label: 'Contact' },
      ],
    },
  ],
} as const;
