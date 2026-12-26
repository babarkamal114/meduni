import Link from 'next/link';
import { AppIcon } from './app-icon';

interface PageHeadProps {
  title: string;
  text?: string;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}

export function PageHead({ title, text, back, children }: PageHeadProps): React.ReactElement {
  return (
    <header className="app-head">
      {back ? (
        <Link href={back.href} className="app-back">
          <AppIcon name="back" size={18} />
          {back.label}
        </Link>
      ) : null}
      <div>
        <div>
          <h1>{title}</h1>
          {text ? <p>{text}</p> : null}
        </div>
        {children}
      </div>
    </header>
  );
}
