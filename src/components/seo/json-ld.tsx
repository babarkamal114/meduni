/** Facts about the page for search engines. "<" is escaped so that text from the database cannot end the script early. */
export function JsonLd({ data }: { data: object | (object | null)[] }): React.ReactElement {
  const items = (Array.isArray(data) ? data : [data]).filter(Boolean);
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(items.length === 1 ? items[0] : items).replace(/</g, '\\u003c') }} />;
}
