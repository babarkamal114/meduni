/** Quiet placeholder in the shape of a page. */
export function LoadingPage(): React.ReactElement {
  return (
    <div className="app-page app-loading" role="status">
      <span className="mu-visually-hidden">Loading</span>
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}
