'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { User, Calendar, Clock, Check, CreditCard } from 'lucide-react';
import type { Stripe } from '@stripe/stripe-js';
// The "pure" build waits until it is called, so Stripe never loads for someone who is only browsing.
import { loadStripe } from '@stripe/stripe-js/pure';
import Link from 'next/link';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import {
  startMemberPayment,
  grantAccessAfterPayment,
} from '@/app/dashboard/webinars/actions';
import { formatLength, formatPrice } from '@/components/marketing/webinar-format';
import type { ProductKind } from '@/lib/orders/paths';
import { purchaseWebinarTicket } from '@/app/dashboard/webinars/actions';

export type WebinarType = 'live' | 'upcoming' | 'recorded';

export interface TicketPurchaseModalData {
  title: string;
  /** The next three are left out for a course. */
  expert?: string;
  date?: string;
  duration?: string;
  price: string;
  /** What a course holds. */
  facts?: string[];
  type: WebinarType | 'course';
}

export type PurchaseResult =
  | { success: true; slug: string }
  | { success: false; error: string };

export type PurchaseFn = (slug: string) => Promise<PurchaseResult>;

interface TicketPurchaseModalProps {
  kind?: ProductKind;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: TicketPurchaseModalData | null;
  webinarSlug?: string;
  onSuccess?: (slug: string) => void;
  onPurchase?: PurchaseFn;
}

function isValidStripePublishableKey(key: string): boolean {
  return key.startsWith('pk_test_') || key.startsWith('pk_live_');
}

const publishableKey =
  typeof window !== 'undefined'
    ? process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim()
    : '';
const stripeConfigured = Boolean(publishableKey && isValidStripePublishableKey(publishableKey));
let stripePromise: Promise<Stripe | null> | undefined;
const getStripe = (): Promise<Stripe | null> => (stripePromise ??= loadStripe(publishableKey ?? ''));

function getPaymentIntentIdFromClientSecret(clientSecret: string): string | null {
  if (!clientSecret.includes('_secret_')) return null;
  return clientSecret.split('_secret_')[0] ?? null;
}

function PaymentForm({
  clientSecret,
  webinarSlug,
  onSuccess: onPaymentSuccess,
  onError,
}: {
  clientSecret: string;
  webinarSlug: string;
  onSuccess: (slug: string) => void;
  onError: (message: string) => void;
}): React.ReactElement {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!stripe || !elements) return;
      setProcessing(true);
      onError('');
      try {
        const { error } = await stripe.confirmPayment({
          elements,
          confirmParams: {
            return_url: typeof window !== 'undefined' ? window.location.href : '',
          },
          redirect: 'if_required',
        });
        if (error) {
          onError(error.message ?? 'Payment failed');
          setProcessing(false);
          return;
        }
        const paymentIntentId = getPaymentIntentIdFromClientSecret(clientSecret);
        if (!paymentIntentId) {
          onError('Invalid payment session.');
          setProcessing(false);
          return;
        }
        const result = await grantAccessAfterPayment(paymentIntentId);
        if (result.success) {
          onPaymentSuccess(result.slug);
        } else {
          onError(result.error);
        }
      } catch (err) {
        onError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        setProcessing(false);
      }
    },
    [stripe, elements, clientSecret, webinarSlug, onPaymentSuccess, onError]
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement
        options={{
          layout: 'tabs',
        }}
      />
      <Button
        type="submit"
        className="h-12 w-full justify-center rounded-full bg-[#0b7a71] text-base hover:bg-[#0b4f4b]"
        disabled={!stripe || processing}
      >
        {processing ? (
          <>
            <svg
              className="mr-2 h-5 w-5 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth={4}
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            Processing
          </>
        ) : (
          'Pay now'
        )}
      </Button>
    </form>
  );
}

export function TicketPurchaseModal({
  kind = 'webinar',
  open,
  onOpenChange,
  data,
  webinarSlug,
  onSuccess,
  onPurchase,
}: TicketPurchaseModalProps): React.ReactElement {
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [intentError, setIntentError] = useState<string | null>(null);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!next) {
        setState('idle');
        setErrorMessage(null);
        setClientSecret(null);
        setIntentError(null);
      }
      onOpenChange(next);
    },
    [onOpenChange]
  );

  useEffect(() => {
    if (!open || !webinarSlug || !stripeConfigured) return;
    const pk = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim();
    if (!pk || !isValidStripePublishableKey(pk)) {
      console.error('[tickets] Stripe publishable key is missing or invalid');
      setIntentError('unavailable');
      setState('ready');
      return;
    }
    setState('loading');
    setIntentError(null);
    startMemberPayment(kind, webinarSlug).then((result) => {
      if ('error' in result) {
        console.error('[tickets] Payment could not start:', result.error);
        setIntentError(result.error);
        setState('ready');
      } else {
        setClientSecret(result.clientSecret);
        setState('ready');
      }
    });
  }, [open, kind, webinarSlug]);

  const handlePaymentSuccess = useCallback(
    (slug: string) => {
      setState('success');
      setTimeout(() => {
        handleOpenChange(false);
        setState('idle');
        onSuccess?.(slug);
      }, 1200);
    },
    [handleOpenChange, onSuccess]
  );

  const handlePaymentError = useCallback((message: string) => {
    setErrorMessage(message);
  }, []);

  const handleLegacyPurchase = useCallback(async () => {
    if (!webinarSlug) {
      setState('loading');
      await new Promise((r) => setTimeout(r, 1500));
      setState('success');
      setTimeout(() => {
        handleOpenChange(false);
        setState('idle');
      }, 1200);
      return;
    }
    setState('loading');
    setErrorMessage(null);
    const result = onPurchase
      ? await onPurchase(webinarSlug)
      : await purchaseWebinarTicket(webinarSlug);
    if (result.success) {
      setState('success');
      setTimeout(() => {
        handleOpenChange(false);
        setState('idle');
        onSuccess?.(result.slug);
      }, 1200);
    } else {
      setState('error');
      setErrorMessage(result.error);
    }
  }, [webinarSlug, onPurchase, onSuccess, handleOpenChange]);

  const isRecorded = data?.type === 'recorded';
  const ctaLabel = isRecorded ? 'Buy the replay' : 'Get ticket';
  const useStripeFlow = Boolean(
    webinarSlug && stripeConfigured &&
      (clientSecret || intentError || state === 'loading')
  );
  const showPaymentForm = Boolean(clientSecret && webinarSlug);
  const showFallbackButton = Boolean(webinarSlug && !stripeConfigured);
  const isShut = kind === 'course' && !stripeConfigured;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-[480px] overflow-y-auto rounded-sm border-[#b9cbc9] bg-white p-6 text-[#0c2b2c] [font-family:Mona_Sans_Variable,system-ui,sans-serif] sm:p-8">
        <DialogHeader className="mb-6">
          <DialogTitle className="pr-6 text-2xl font-normal leading-tight tracking-tight text-[#0c2b2c]">
            {data?.title ?? 'Webinar'}
          </DialogTitle>
        </DialogHeader>
        {data && (
          <>
            <div className="space-y-4 mb-6">
              {[
                { Icon: User, text: data.expert },
                { Icon: Calendar, text: data.date },
                { Icon: Clock, text: data.duration && formatLength(data.duration) },
                ...(data.facts ?? []).map((text) => ({ Icon: Check, text })),
              ].map(({ Icon, text }) =>
                text ? (
                  <div key={text} className="flex items-center gap-3">
                    <Icon className="h-4 w-4 text-[#48605f] shrink-0" strokeWidth={1.5} />
                    <span className="text-sm text-[#48605f]">{text}</span>
                  </div>
                ) : null
              )}
            </div>
            <div className="border-y border-[#b9cbc9] py-4 mb-6">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#48605f]">Total</span>
                <span className="text-2xl font-light text-[#0c2b2c]">
                  {formatPrice(data.price)}
                </span>
              </div>
            </div>

            <p className="mb-6 text-sm text-[#48605f]">
              By paying you agree to our{' '}
              <Link href="/terms" target="_blank" className="underline underline-offset-2">
                terms
              </Link>
              , which explain refunds and your right to cancel.
            </p>

            {errorMessage && (
              <p className="text-sm text-red-600 mb-3">{errorMessage}</p>
            )}

            {showPaymentForm && clientSecret && webinarSlug ? (
              <Elements
                stripe={getStripe()}
                options={{
                  clientSecret,
                  appearance: {
                    theme: 'stripe',
                    variables: { borderRadius: '2px', colorPrimary: '#0b7a71', colorText: '#0c2b2c' },
                  },
                }}
              >
                <PaymentForm
                  clientSecret={clientSecret}
                  webinarSlug={webinarSlug}
                  onSuccess={handlePaymentSuccess}
                  onError={handlePaymentError}
                />
              </Elements>
            ) : useStripeFlow && state === 'loading' ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 flex flex-col items-center justify-center gap-3">
                <svg
                  className="h-8 w-8 animate-spin text-slate-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  aria-hidden
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth={4}
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <p className="text-sm text-[#48605f]">Preparing payment form…</p>
              </div>
            ) : isShut || (useStripeFlow && intentError) ? (
              <p className="rounded-sm border border-[#b9cbc9] bg-[#eef4f3] p-4 text-sm">
                {intentError?.startsWith('You already') ? intentError : 'Card payments are not available right now. Nothing has been charged. Please try again later.'}
              </p>
            ) : showFallbackButton || !useStripeFlow ? (
              <Button
                className={`h-12 w-full justify-center rounded-full bg-[#0b7a71] text-base hover:bg-[#0b4f4b] ${state === 'success' ? 'bg-[#0b7a71] hover:bg-[#0b7a71]' : ''}`}
                onClick={handleLegacyPurchase}
                disabled={state === 'loading'}
              >
                {state === 'idle' && (
                  <>
                    {ctaLabel}
                    <svg
                      className="ml-2 h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"
                      />
                    </svg>
                  </>
                )}
                {state === 'loading' && (
                  <>
                    <svg
                      className="mr-2 h-5 w-5 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                      aria-hidden
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth={4}
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Processing
                  </>
                )}
                {state === 'success' && (
                  <>
                    <Check className="mr-2 h-5 w-5" strokeWidth={2} />
                    Ticket confirmed
                  </>
                )}
                {state === 'error' && <>Try again</>}
              </Button>
            ) : null}

            <p className="text-center text-xs text-[#48605f] mt-3 flex items-center justify-center gap-1">
              <CreditCard className="h-3.5 w-3.5" strokeWidth={1.5} />
              Payment is handled securely by Stripe.
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
