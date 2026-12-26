import { LinkButton } from './link-button';

const INCLUDED = [
  'Your place at the live session',
  'The replay, whenever you want it',
  'Downloadable notes and materials',
  'A CPD certificate where the session is eligible',
];

interface PricingSectionProps {
  displayText: string;
  description: string;
  headingLevel?: 'h1' | 'h2';
}

export function PricingSection({ displayText, description, headingLevel = 'h2' }: PricingSectionProps): React.ReactElement {
  const Heading = headingLevel;
  return (
    <section className="mu-price">
      <div>
        <Heading>{displayText} a webinar</Heading>
        <p>{description}</p>
        <div className="mu-actions">
          <LinkButton href="/webinars" label="Browse webinars" variant="secondary" />
        </div>
      </div>
      <ul>
        {INCLUDED.map((item) => (
          <li key={item}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 10.5l4 4 8-9" />
            </svg>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
