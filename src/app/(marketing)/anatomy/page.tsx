import type { Metadata } from 'next';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { AnatomyViewer } from '@/components/marketing/anatomy-viewer';
import { MoreToRead } from '@/components/marketing/more-to-read';
import { ClosingSection } from '@/components/marketing/closing-section';

export const metadata: Metadata = genMetadata({
  title: 'Free 3D anatomy models: heart, eye, inner ear and lungs',
  description: 'Slice, turn and label free 3D models of the heart, eye, inner ear and lungs in your browser. No account or download needed.',
  type: 'website',
  url: '/anatomy',
});

export default function Page(): React.ReactElement {
  return (
    <>
      <header className="mu-intro is-tight">
        <div>
          <h1>3D anatomy models you can slice</h1>
          <p>
            Move the line to go from a contour drawing to a solid organ. Pick a numbered point to see what it is and why
            it matters in practice.
          </p>
        </div>
      </header>
      <AnatomyViewer />
      <p className="mu-note">
        These are simplified teaching models, built to show how structures relate to each other. They are not to scale and
        are not a substitute for an atlas.
      </p>
      <MoreToRead title="One organ at a time" links={[{ href: '/anatomy/heart', title: 'Heart' }, { href: '/anatomy/eye', title: 'Eye' }, { href: '/anatomy/inner-ear', title: 'Inner ear' }, { href: '/anatomy/lungs', title: 'Lungs and airway' }]} />
      <ClosingSection
        title="See it taught with real cases"
        text="Each webinar takes one topic from the anatomy through to the exam station."
      />
    </>
  );
}
