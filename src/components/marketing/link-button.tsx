'use client';

import Link from 'next/link';
import { Button } from '@astryxdesign/core/Button';

interface LinkButtonProps {
  href: string;
  label: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

/** Astryx button that navigates with next/link. */
export function LinkButton({ href, label, variant = 'primary', size = 'lg' }: LinkButtonProps): React.ReactElement {
  return <Button as={Link} href={href} label={label} variant={variant} size={size} />;
}
