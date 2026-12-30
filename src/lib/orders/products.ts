import type Stripe from 'stripe';
import { canBuy, priceInPence } from '@/components/marketing/webinar-format';
import { getCatalogue, lessonCount } from '@/lib/data/catalogue';
import { readCourses } from '@/lib/data/courses';
import { getDraftIds } from '@/lib/data/drafts';
import { enrol, enrolmentsOf, isNotThere } from '@/lib/data/enrolments';
import { getPurchasedWebinarSlugsForUser, getWebinarBySlug, registerUserForWebinarAsAdmin } from '@/lib/data/webinars';
import { createAdminClient } from '@/lib/supabase/admin';
import { LEAST_PENCE, type ProductKind } from './paths';

export interface Product {
  kind: ProductKind;
  id: string;
  slug: string;
  title: string;
  /** The second line on the invoice. */
  detail: string;
  pence: number | null;
  isOnSale: boolean;
  /** A webinar that has happened, so there is something to open straight away. */
  isReplay: boolean;
}

/** `anyState` also finds drafts, for a payment that has already been made. */
export async function loadProduct(kind: ProductKind, slug: string, anyState = false): Promise<Product | null> {
  if (kind === 'webinar') {
    const webinar = await getWebinarBySlug(slug, anyState);
    return webinar && { kind, id: webinar.id, slug: webinar.slug, title: webinar.title, detail: webinar.expert, pence: priceInPence(webinar.price), isOnSale: canBuy(webinar), isReplay: webinar.status === 'recorded' };
  }
  const [rows, { courses }, drafts] = await Promise.all([readCourses(), getCatalogue(), getDraftIds()]);
  const row = rows?.find((course) => course.slug === slug);
  if (!row || (drafts.has(row.id) && !anyState)) return null;
  const listed = courses.find((course) => course.id === row.id);
  const pence = row.price_pence ?? 0;
  return {
    kind,
    id: row.id,
    slug: row.slug,
    title: row.title,
    detail: listed ? lessonCount(listed.modules.flatMap((module) => module.lessons)) : '',
    pence: pence || null,
    isOnSale: Boolean(listed) && pence >= LEAST_PENCE,
    isReplay: false,
  };
}

const TABLES: Record<ProductKind, { table: string; column: string; of: string }> = {
  webinar: { table: 'webinar_registrations', column: 'webinar_id', of: 'webinars' },
  course: { table: 'course_enrolments', column: 'course_id', of: 'learning_courses' },
};

/** What a payment was for. The web address can change after someone starts paying, so go by the ID first. */
export async function productOf({ metadata }: Stripe.PaymentIntent): Promise<Product | null> {
  const kind: ProductKind | null = metadata?.webinar_slug ? 'webinar' : metadata?.course_slug ? 'course' : null;
  if (!kind) return null;
  const id = metadata[`${kind}_id`];
  const { data: row } = id ? await (createAdminClient() as any).from(TABLES[kind].of).select('slug').eq('id', id).maybeSingle() : { data: null };
  return loadProduct(kind, row?.slug ?? metadata[`${kind}_slug`], true);
}

export const isSale = ({ metadata }: Stripe.PaymentIntent): boolean => Boolean(metadata?.webinar_slug || metadata?.course_slug);
export const metadataFor = (product: Product): Record<string, string> => ({ [`${product.kind}_id`]: product.id, [`${product.kind}_slug`]: product.slug });

export async function owns(userId: string, product: Product): Promise<boolean> {
  if (product.kind === 'webinar') return (await getPurchasedWebinarSlugsForUser(userId)).includes(product.slug);
  return (await enrolmentsOf(userId)).some((entry) => entry.course_id === product.id);
}

export const give = async (userId: string, product: Product, paymentId: string): Promise<{ error: string | null }> =>
  product.kind === 'webinar' ? registerUserForWebinarAsAdmin(userId, product.id, paymentId) : enrol(userId, product.id, paymentId);

export interface Purchase {
  kind: ProductKind;
  /** The ticket or enrolment. */
  id: string;
  userId: string;
  productId: string;
}

/** The ticket or course that a payment bought, if it has been handed over. */
export async function purchaseFor(paymentId: string): Promise<Purchase | null> {
  for (const kind of ['webinar', 'course'] as const) {
    const { table, column } = TABLES[kind];
    const { data, error } = await (createAdminClient() as any).from(table).select(`id, user_id, ${column}`).eq('stripe_payment_intent_id', paymentId).limit(1).maybeSingle();
    if (error && !isNotThere(error)) throw new Error(error.message);
    if (data) return { kind, id: data.id, userId: data.user_id, productId: data[column] };
  }
  return null;
}

export async function movePurchase({ kind, id }: Purchase, userId: string): Promise<void> {
  const { error } = await (createAdminClient() as any).from(TABLES[kind].table).update({ user_id: userId }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function removePurchase({ kind, id }: Purchase): Promise<void> {
  const { error } = await (createAdminClient() as any).from(TABLES[kind].table).delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function titleOf({ kind, productId }: Purchase): Promise<string | null> {
  const { data } = await (createAdminClient() as any).from(TABLES[kind].of).select('title').eq('id', productId).maybeSingle();
  return data?.title ?? null;
}

/** True when they hold no tickets and no courses. */
export async function ownsNothing(userId: string): Promise<boolean> {
  return !(await getPurchasedWebinarSlugsForUser(userId)).length && !(await enrolmentsOf(userId)).length;
}
