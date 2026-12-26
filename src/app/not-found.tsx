import Link from 'next/link';

/** Only for missing pages outside the public site, which has its own version. */
export default function NotFound(): React.ReactElement {
  return (
    <main className="grid min-h-screen place-content-center gap-4 bg-[#eef4f3] px-6 text-center text-[#0c2b2c]">
      <h1 className="text-3xl font-light">We could not find that page</h1>
      <p>It may have moved, or the link may be wrong.</p>
      <Link href="/" className="underline underline-offset-4">
        Go to the home page
      </Link>
    </main>
  );
}
