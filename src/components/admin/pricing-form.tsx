'use client';

import { Button } from '@astryxdesign/core/Button';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { updatePricingSettings } from '@/app/admin/settings/actions';
import type { PricingConfig } from '@/lib/data/settings';
import { useEditor } from './use-editor';

export function PricingForm({ pricing }: { pricing: PricingConfig }): React.ReactElement {
  const editor = useEditor<PricingConfig>({ initial: pricing, save: updatePricingSettings });
  const { values, set, status } = editor;
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void editor.submit();
      }}
    >
      <TextInput label="Headline price" description="Shown on the home and pricing pages" size="lg" width="100%" value={values.display_text} onChange={(display_text) => set({ display_text })} status={status('display_text')} />
      <TextArea label="Description" rows={3} width="100%" value={values.description} onChange={(description) => set({ description })} status={status('description')} />
      <NumberInput label="Usual webinar price in pounds" description="Filled in for you when you add a webinar" min={0} step={0.5} width="280px" value={values.default_price} onChange={(default_price) => set({ default_price })} status={status('default_price')} />
      {editor.error ? (
        <p className="adm-problem" role="alert">
          {editor.error}
        </p>
      ) : null}
      <Button type="submit" label="Save pricing" variant="primary" size="md" isLoading={editor.saving} isDisabled={!editor.dirty} />
    </form>
  );
}
