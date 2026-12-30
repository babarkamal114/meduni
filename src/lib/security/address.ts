/** The visitor's internet address. On Vercel these headers are set by Vercel, so a visitor cannot fake them. */
export const addressIn = (head: Headers): string => head.get('x-vercel-forwarded-for')?.split(',')[0].trim() || head.get('x-real-ip')?.trim() || head.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
