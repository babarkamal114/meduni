import { LineIcon, type LineIconName } from './line-icon';

export interface Feature {
  icon: LineIconName;
  title: string;
  text: string;
}

/** Ruled grid of icon, title and text. */
export function FeatureList({ items, ordered = false }: { items: Feature[]; ordered?: boolean }): React.ReactElement {
  const List = ordered ? 'ol' : 'ul';
  return (
    <List className={`mu-features ${ordered ? 'is-steps' : ''}`} data-count={items.length}>
      {items.map((item) => (
        <li key={item.title}>
          <LineIcon name={item.icon} />
          <h3>{item.title}</h3>
          <p>{item.text}</p>
        </li>
      ))}
    </List>
  );
}
