'use client';

import { useEffect, useState, useTransition } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Selector } from '@astryxdesign/core/Selector';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { submitContactForm } from '@/app/(auth)/actions/contact';
import { CONTACT_SUBJECTS } from './contact-subjects';

const EMPTY = { name: '', email: '', message: '' };

export function ContactForm({ initialSubject = 'Registration' }: { initialSubject?: string }): React.ReactElement {
  const [values, setValues] = useState(EMPTY);
  const [subject, setSubject] = useState(initialSubject);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  // The assistant hands a question over here when it cannot answer it.
  useEffect(() => {
    const take = (): void => {
      try {
        const message = sessionStorage.getItem('meduni:question');
        sessionStorage.removeItem('meduni:question');
        if (message) setValues((now) => ({ ...now, message: now.message || message }));
      } catch {}
    };
    take();
    window.addEventListener('meduni:question', take);
    return () => window.removeEventListener('meduni:question', take);
  }, []);

  const status = (field: string): { type: 'error'; message: string } | undefined =>
    errors[field] ? { type: 'error', message: errors[field][0] } : undefined;

  const set = (field: keyof typeof EMPTY) => (value: string): void => setValues((now) => ({ ...now, [field]: value }));

  const submit = (event: React.FormEvent): void => {
    event.preventDefault();
    setErrors({});
    setResult(null);
    const data = new FormData();
    Object.entries({ ...values, subject }).forEach(([key, value]) => data.set(key, value));
    startTransition(async () => {
      const response = await submitContactForm(data);
      if (response.success) {
        setResult({ ok: true, text: response.message ?? 'Message sent. We will reply by email.' });
        setValues(EMPTY);
      } else {
        setErrors(response.fieldErrors ?? {});
        setResult({ ok: false, text: response.error });
      }
    });
  };

  const teaching = subject === 'Faculty / Teach With Us';

  return (
    <form className="mu-form" onSubmit={submit} noValidate>
      <TextInput
        label="Full name"
        size="lg"
        width="100%"
        autoComplete="name"
        isRequired
        value={values.name}
        onChange={set('name')}
        status={status('name')}
      />
      <TextInput
        label="Email address"
        type="email"
        size="lg"
        width="100%"
        autoComplete="email"
        isRequired
        value={values.email}
        onChange={set('email')}
        status={status('email')}
      />
      <Selector
        label="What is it about?"
        size="lg"
        width="100%"
        options={CONTACT_SUBJECTS.map((value) => ({ value, label: value }))}
        value={subject}
        onChange={(value) => setSubject(value ?? 'General')}
        status={status('subject')}
      />
      <TextArea
        label="Message"
        rows={6}
        width="100%"
        isRequired
        description={
          teaching ? 'Please include your clinical background, GMC number, teaching interests and topics.' : undefined
        }
        value={values.message}
        onChange={set('message')}
        status={status('message')}
      />
      <div>
        <Button type="submit" label="Send message" variant="primary" size="lg" isLoading={isPending} />
      </div>
      <p role="status" className={result ? (result.ok ? 'mu-ok' : 'mu-error') : 'mu-visually-hidden'}>
        {result?.text}
      </p>
    </form>
  );
}
