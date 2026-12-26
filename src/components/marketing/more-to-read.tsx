import Link from 'next/link';

/** Links to related pages, so nobody reaches a dead end. */
export function MoreToRead({ links, title = 'Where to go next' }: { links: { href: string; title: string }[]; title?: string }): React.ReactElement {
  return (
    <nav className="mu-section mu-more" aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href}>{link.title}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
