'use client';

import { Collapsible, CollapsibleGroup } from '@astryxdesign/core/Collapsible';

export interface FaqItem {
  question: string;
  answer: string;
}

export function FaqList({ items }: { items: FaqItem[] }): React.ReactElement {
  return (
    <CollapsibleGroup type="single" hasDividers density="spacious" chevronPosition="end" className="mu-faq">
      {items.map((item) => (
        <Collapsible key={item.question} value={item.question} trigger={<span className="mu-faq-q">{item.question}</span>}>
          <p className="mu-faq-a">{item.answer}</p>
        </Collapsible>
      ))}
    </CollapsibleGroup>
  );
}
