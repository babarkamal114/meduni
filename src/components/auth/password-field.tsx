'use client';

import { useState } from 'react';
import { TextInput } from '@astryxdesign/core/TextInput';

interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  error?: string;
  /** Show how strong a new password is. */
  meter?: boolean;
}

const WORDS = ['Too short', 'Easy to guess', 'Fair', 'Good', 'Strong'];

function strength(value: string): number {
  if (value.length < 8) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((test) => test.test(value)).length;
  const varied = new Set(value).size;
  if (varied < 5 || /^(password|12345678|qwerty)/i.test(value)) return 1;
  return Math.min(4, 1 + Number(value.length >= 12) + Number(value.length >= 16) + Number(kinds >= 2) + Number(kinds >= 3));
}

export function PasswordField({ label, value, onChange, autoComplete, error, meter }: PasswordFieldProps): React.ReactElement {
  const [shown, setShown] = useState(false);
  const level = strength(value);
  return (
    <div className="auth-password">
      <button type="button" onClick={() => setShown(!shown)} aria-pressed={shown} aria-label={shown ? 'Hide password' : 'Show password'}>
        {shown ? 'Hide' : 'Show'}
      </button>
      <TextInput
        label={label}
        type={shown ? 'text' : 'password'}
        size="lg"
        width="100%"
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        autoCapitalize="none"
        hasSpellCheck={false}
        status={error ? { type: 'error', message: error } : undefined}
      />
      {meter ? (
        <div className="auth-meter" data-level={value ? level : 'none'}>
          <span aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <small aria-live="polite">{value ? WORDS[level] : 'At least 8 characters'}</small>
        </div>
      ) : null}
    </div>
  );
}
