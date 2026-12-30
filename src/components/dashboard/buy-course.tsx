'use client';

import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { priceLabel } from '@/lib/orders/paths';
import { TicketPurchaseModal } from './ticket-purchase-modal';

interface BuyCourseProps {
  slug: string;
  title: string;
  pence: number;
  facts: string[];
}

/** The buy button for someone who is signed in. */
export function BuyCourse({ slug, title, pence, facts }: BuyCourseProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button size="lg" variant="primary" label={`Buy for ${priceLabel(pence)}`} onClick={() => setIsOpen(true)} />
      <TicketPurchaseModal
        kind="course"
        open={isOpen}
        onOpenChange={setIsOpen}
        data={{ title, price: priceLabel(pence), facts, type: 'course' }}
        webinarSlug={slug}
        onSuccess={() => window.location.assign(`/dashboard/learning/course/${slug}`)}
      />
    </>
  );
}
