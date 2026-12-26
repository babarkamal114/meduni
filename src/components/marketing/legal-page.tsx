import { siteConfig } from '@/config/site';

export interface LegalSection {
  id: string;
  title: string;
  body: React.ReactNode;
}

interface LegalPageProps {
  title: string;
  updated: string;
  /** The points most people come for, in a sentence each. */
  short: string[];
  sections: LegalSection[];
}

/** Layout for the privacy, terms and cookies pages: a short version first, then the detail with a list to jump from. */
export function LegalPage({ title, updated, short, sections }: LegalPageProps): React.ReactElement {
  return (
    <article className="legal">
      <header>
        <h1>{title}</h1>
        <p>Last updated {updated}</p>
      </header>
      <section className="legal-short" aria-labelledby="short">
        <h2 id="short">The short version</h2>
        <ul>
          {short.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </section>
      <div className="legal-body">
        <nav aria-label="On this page">
          <ol>
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.title}</a>
              </li>
            ))}
          </ol>
        </nav>
        <div>
          {sections.map((section) => (
            <section key={section.id} id={section.id}>
              <h2>{section.title}</h2>
              {section.body}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}

/** Who runs the site, worded the same on every legal page. */
export function CompanyDetails(): React.ReactElement {
  const { company, contactEmail } = siteConfig;
  return (
    <address>
      <strong>{company.name}</strong>
      Registered in England and Wales, company number {company.number}
      <br />
      Registered office: {company.address}
      <br />
      <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
    </address>
  );
}
