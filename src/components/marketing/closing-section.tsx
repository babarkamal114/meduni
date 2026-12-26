import { LinkButton } from './link-button';

export function ClosingSection({ title, text, href = '/webinars', label = 'Browse webinars' }: { title: string; text: string; href?: string; label?: string }): React.ReactElement {
  return (
    <section className="mu-section mu-closing">
      <h2>{title}</h2>
      <p>{text}</p>
      <LinkButton href={href} label={label} />
    </section>
  );
}
