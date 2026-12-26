import { LineIcon, type LineIconName } from '@/components/marketing/line-icon';
import { LinkButton } from '@/components/marketing/link-button';

interface EmptyPanelProps {
  icon: LineIconName;
  title: string;
  text: string;
  href?: string;
  label?: string;
}

export function EmptyPanel({ icon, title, text, href, label }: EmptyPanelProps): React.ReactElement {
  return (
    <div className="app-empty">
      <LineIcon name={icon} />
      <h2>{title}</h2>
      <p>{text}</p>
      {href && label ? <LinkButton href={href} label={label} size="md" /> : null}
    </div>
  );
}
