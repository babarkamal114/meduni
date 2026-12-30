'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import type { Stripe } from '@stripe/stripe-js';
import { loadStripe } from '@stripe/stripe-js/pure';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { HumanCheck } from '@/components/auth/human-check';
import { checkoutPath, homePath, priceLabel, signInTo, type ProductKind } from '@/lib/orders/paths';
import { startOrder } from './actions';

const KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() ?? '';
let loading: Promise<Stripe | null> | undefined;
const getStripe = (): Promise<Stripe | null> => (loading ??= loadStripe(KEY).catch(() => null));

interface CheckoutFormProps {
  kind: ProductKind;
  slug: string;
  pence: number;
}

function Fields({ kind, slug, pence }: CheckoutFormProps): React.ReactElement {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [wantsNews, setWantsNews] = useState(false);
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [problem, setProblem] = useState<{ text: string; isOwned?: boolean } | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [human, setHuman] = useState('');
  const [round, setRound] = useState(0);
  const [cardFailed, setCardFailed] = useState(false);
  const trap = useRef<HTMLInputElement>(null);
  const openedAt = useRef(0);
  useEffect(() => {
    openedAt.current = Date.now();
  }, []);

  const status = (field: string): { type: 'error'; message: string } | undefined => (fields[field] ? { type: 'error', message: fields[field][0] } : undefined);

  const pay = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    if (!stripe || !elements || isPaying) return;
    setIsPaying(true);
    setProblem(null);
    setFields({});
    let isLeaving = false;
    try {
      const { error: incomplete } = await elements.submit();
      const started = await startOrder({
        kind,
        slug,
        pence,
        name,
        email,
        wantsNews,
        human,
        website: trap.current?.value ?? '',
        seconds: (Date.now() - openedAt.current) / 1000,
      }).finally(() => {
        // Each answer to the "are you a person" check works once.
        setHuman('');
        setRound((now) => now + 1);
      });
      if ('error' in started) {
        setFields(started.fields ?? {});
        if (started.error) setProblem({ text: started.error, isOwned: started.isOwned });
        return;
      }
      // Stripe marks the box that needs attention.
      if (incomplete) return;
      const done = `${checkoutPath(kind, slug)}/done?order=${started.id}`;
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        clientSecret: started.clientSecret,
        confirmParams: { return_url: `${window.location.origin}${done}`, payment_method_data: { billing_details: { name: name.trim(), email: email.trim() } } },
        redirect: 'if_required',
      });
      // "Already paid" can come back as an error if the first answer was lost on the way.
      if (error && error.payment_intent?.status !== 'succeeded') {
        setProblem({ text: `${error.message ?? 'The payment did not go through.'} You have not been charged.` });
        return;
      }
      if (paymentIntent || error) {
        isLeaving = true;
        router.push(done);
      }
    } catch {
      setProblem({ text: 'We lost the connection, so we are not sure whether the payment went through. Check your email before you try again.' });
    } finally {
      if (!isLeaving) setIsPaying(false);
    }
  };

  return (
    <form className="mu-form" onSubmit={pay} noValidate>
      <TextInput label="Full name" description={`Use your real name. It goes on your ${kind === 'webinar' ? 'ticket and certificates' : 'certificates'}.`} size="lg" width="100%" autoComplete="name" value={name} onChange={setName} status={status('name')} />
      <TextInput label="Email" type="email" description={kind === 'webinar' ? 'We send your ticket and your joining details here.' : 'We send your receipt and your way in here.'} size="lg" width="100%" autoComplete="email" value={email} onChange={setEmail} status={status('email')} />
      <div className="mu-visually-hidden" aria-hidden="true">
        <label>
          Website
          <input ref={trap} name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="mu-card-box">
        {cardFailed ? (
          <p role="alert" className="mu-error">
            The card form did not load. Check your connection, turn off any ad blocker for this page, then reload it.
          </p>
        ) : (
          <PaymentElement options={{ layout: 'tabs' }} onLoadError={() => setCardFailed(true)} />
        )}
      </div>
      <label className="mu-tick">
        <input type="checkbox" checked={wantsNews} onChange={(event) => setWantsNews(event.target.checked)} />
        Email me about new webinars and courses
      </label>
      <HumanCheck round={round} onToken={setHuman} />
      {problem ? (
        <p role="alert" className="mu-error">
          {problem.text} {problem.isOwned ? <Link href={signInTo(homePath(kind, slug))}>Sign in to open it</Link> : null}
        </p>
      ) : null}
      <Button type="submit" label={`Pay ${priceLabel(pence)}`} variant="primary" size="lg" width="100%" isLoading={isPaying} isDisabled={!stripe || cardFailed} />
      <p className="mu-ticket-note">
        Stripe handles the payment, so we never see your card number. By paying you agree to our{' '}
        <Link href="/terms" target="_blank">
          terms
        </Link>
        , which cover refunds and your right to cancel. We make a free account for you with this email. Our{' '}
        <Link href="/privacy" target="_blank">
          privacy policy
        </Link>{' '}
        explains how we use your details.
      </p>
    </form>
  );
}

export function CheckoutForm(props: CheckoutFormProps): React.ReactElement {
  const [stripe, setStripe] = useState<Stripe | null | 'waiting'>('waiting');
  useEffect(() => {
    if (/^pk_(test|live)_/.test(KEY)) void getStripe().then(setStripe);
    else setStripe(null);
  }, []);
  const options = useMemo(
    () => ({
      mode: 'payment' as const,
      amount: props.pence,
      currency: 'gbp',
      appearance: { theme: 'stripe' as const, variables: { borderRadius: '2px', colorPrimary: '#0b7a71', colorText: '#0c2b2c', colorDanger: '#a83c32' } },
    }),
    [props.pence]
  );
  if (!stripe) {
    return (
      <div className="mu-form">
        <p role="alert">Card payments are not available right now. You have not been charged. Reload the page to try again, or come back later.</p>
      </div>
    );
  }
  return (
    <Elements stripe={stripe === 'waiting' ? null : stripe} options={options}>
      <Fields {...props} />
    </Elements>
  );
}
