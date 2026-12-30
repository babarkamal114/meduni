interface PageIntroProps {
  title: string;
  lead: string;
  plate?: 'heart' | 'eye' | 'inner-ear' | 'lungs';
  children?: React.ReactNode;
}

export function PageIntro({ title, lead, plate, children }: PageIntroProps): React.ReactElement {
  return (
    <header className={`mu-intro ${plate ? 'has-plate' : ''}`}>
      <div>
        <h1>{title}</h1>
        <p>{lead}</p>
        {children ? <div className="mu-actions">{children}</div> : null}
      </div>
      {plate ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/images/plates/${plate}.svg`} alt="" className="mu-intro-plate" />
      ) : null}
    </header>
  );
}
