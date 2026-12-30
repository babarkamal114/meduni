'use client';

import { useState, useTransition } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Switch } from '@astryxdesign/core/Switch';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useToast } from '@astryxdesign/core/Toast';
import { changePassword, updateEmailPreferences, updateProfile } from '@/app/dashboard/settings/actions';
import { PasswordField } from '@/components/auth/password-field';
import { AppIcon } from './app-icon';

interface SettingsFormProps {
  user: { full_name: string | null; email: string };
  emailPreferences: { marketing_emails: boolean; purchase_emails: boolean } | null;
}

const LOST = 'That could not be saved. Check your connection and try again.';

export function SettingsForm({ user, emailPreferences }: SettingsFormProps): React.ReactElement {
  const toast = useToast();

  const [name, setName] = useState(user.full_name ?? '');
  const [savedName, setSavedName] = useState(user.full_name ?? '');
  const [nameError, setNameError] = useState<string>();
  const [savingName, saveName] = useTransition();

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [passwordError, setPasswordError] = useState<{ field?: string; text: string }>();
  const [savingPassword, savePassword] = useTransition();

  const [prefs, setPrefs] = useState({
    marketing: emailPreferences?.marketing_emails ?? true,
    purchase: emailPreferences?.purchase_emails ?? true,
  });

  const changePref = async (change: Partial<typeof prefs>): Promise<void> => {
    const before = prefs;
    const after = { ...prefs, ...change };
    setPrefs(after);
    const data = new FormData();
    if (after.marketing) data.set('marketing_emails', 'on');
    if (after.purchase) data.set('purchase_emails', 'on');
    try {
      const result = await updateEmailPreferences(data);
      if (!result.success) throw new Error(result.error);
      toast({ body: 'Email settings saved' });
    } catch {
      setPrefs(before);
      toast({ body: LOST, type: 'error' });
    }
  };

  return (
    <div className="app-settings">
      <section>
        <div>
          <h2>Profile</h2>
          <p>Your name appears on certificates.</p>
        </div>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setNameError(undefined);
            const data = new FormData();
            data.set('full_name', name.trim());
            saveName(async () => {
              const result = await updateProfile(data);
              if (!result.success) return setNameError(result.error ?? LOST);
              setSavedName(name.trim());
              toast({ body: 'Name saved' });
            });
          }}
        >
          <TextInput label="Full name" size="lg" width="100%" autoComplete="name" value={name} onChange={setName} status={nameError ? { type: 'error', message: nameError } : undefined} />
          <TextInput label="Email address" size="lg" width="100%" value={user.email} onChange={() => undefined} isReadOnly description="To change this, contact us from your current address." />
          <Button type="submit" label="Save name" variant="primary" size="md" isLoading={savingName} isDisabled={name.trim() === savedName} />
        </form>
      </section>

      <section>
        <div>
          <h2>Password</h2>
          <p>Use one you do not use anywhere else.</p>
        </div>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setPasswordError(undefined);
            savePassword(async () => {
              const result = await changePassword(current, next);
              if (!result.success) return setPasswordError({ field: result.field, text: result.error ?? LOST });
              setCurrent('');
              setNext('');
              toast({ body: 'Password changed' });
            });
          }}
        >
          <PasswordField label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" error={passwordError?.field === 'current' ? passwordError.text : undefined} />
          <PasswordField label="New password" value={next} onChange={setNext} autoComplete="new-password" error={passwordError && passwordError.field !== 'current' ? passwordError.text : undefined} meter />
          <Button type="submit" label="Change password" variant="primary" size="md" isLoading={savingPassword} isDisabled={!current || !next} />
        </form>
      </section>

      <section>
        <div>
          <h2>Emails</h2>
          <p>Changes save straight away.</p>
        </div>
        <div>
          <Switch
            label="New webinars and lessons"
            description="An email when something new is added."
            labelPosition="start"
            labelSpacing="spread"
            width="100%"
            value={prefs.marketing}
            onChange={(marketing) => void changePref({ marketing })}
          />
          <Switch
            label="Session reminders"
            description="An email the day before and an hour before. Tickets and invoices always come."
            labelPosition="start"
            labelSpacing="spread"
            width="100%"
            value={prefs.purchase}
            onChange={(purchase) => void changePref({ purchase })}
          />
        </div>
      </section>

      <section>
        <div>
          <h2>Your data</h2>
          <p>What we hold about your account.</p>
        </div>
        <div>
          <a className="app-textlink" href="/api/account/export" download>
            <AppIcon name="download" size={19} /> Download my data
          </a>
          <p>
            To close your account and delete your data, <a href="/contact">send us a message</a>.
          </p>
        </div>
      </section>
    </div>
  );
}
