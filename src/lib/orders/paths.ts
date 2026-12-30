/** The two things people can buy. */
export type ProductKind = 'webinar' | 'course';

/** The page that describes it. */
export const pagePath = (kind: ProductKind, slug: string): string => `/${kind}s/${slug}`;
/** Where someone without an account buys it. */
export const checkoutPath = (kind: ProductKind, slug: string): string => `${pagePath(kind, slug)}/${kind === 'webinar' ? 'ticket' : 'buy'}`;
/** Where they use it once it is theirs. */
export const homePath = (kind: ProductKind, slug: string): string => (kind === 'webinar' ? `/dashboard/webinars/${slug}` : `/dashboard/learning/course/${slug}`);
export const signInTo = (path: string): string => `/sign-in?redirect=${encodeURIComponent(path)}`;

/** The smallest card payment Stripe takes in pounds. */
export const LEAST_PENCE = 30;
/** "Free", "£20" or "£4.50". */
export const priceLabel = (pence: number): string => (pence ? `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}` : 'Free');
