import Link from 'next/link';
import { casePath, entryHref, type CatalogueCase } from '@/lib/data/catalogue';
import { ShortText } from './short-text';

/** Case studies as rows. Each one opens the case, after sign-up for anyone without an account. */
export function CaseRows({ cases, isSignedIn }: { cases: CatalogueCase[]; isSignedIn: boolean }): React.ReactElement {
  return (
    <ul className="mu-rows">
      {cases.map((item) => (
        <li key={item.id}>
          <p className="mu-row-date">{item.specialty || 'Case study'}</p>
          <div className="mu-row-main">
            <h3>
              <Link href={entryHref(casePath(item.id), isSignedIn)}>{item.title}</Link>
            </h3>
            {item.description ? <ShortText text={item.description} about={item.title} /> : null}
          </div>
          <p className="mu-row-price">
            {item.difficulty ? <strong>{item.difficulty[0].toUpperCase() + item.difficulty.slice(1)}</strong> : null}
            {item.time ? <span>{item.time}</span> : null}
          </p>
        </li>
      ))}
    </ul>
  );
}
