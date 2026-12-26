interface NavbarWrapperProps {
  children: React.ReactNode;
}

export function NavbarWrapper({ children }: NavbarWrapperProps): React.ReactElement {
  return (
    <nav className="mu-nav" aria-label="Main">
      <div>{children}</div>
    </nav>
  );
}
