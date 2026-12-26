import { notFound } from 'next/navigation';

/** Sends every unknown address to the not-found page with the site's own menu and footer around it. */
export default function MissingPage(): never {
  notFound();
}
