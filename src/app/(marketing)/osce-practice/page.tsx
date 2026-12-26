import type { Metadata } from 'next';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { ClosingSection } from '@/components/marketing/closing-section';
import { MoreToRead } from '@/components/marketing/more-to-read';
import { OsceStation } from '@/components/marketing/osce-station';

export const metadata: Metadata = genMetadata({
  title: 'Dizziness and vertigo OSCE station with mark sheet',
  description: 'Practise a dizziness and vertigo OSCE station online. Eight minutes on the clock, one patient, and a ten-point mark sheet to check yourself against. Free.',
  type: 'website',
  url: '/osce-practice',
});

export default function Page(): React.ReactElement {
  return (
    <>
      <header className="mu-intro is-tight">
        <div>
          <h1>Practise a dizziness and vertigo OSCE station</h1>
          <p>Eight minutes, one patient, ten points to cover. This station comes from our vertigo session.</p>
        </div>
      </header>
      <OsceStation />
      <p className="mu-note">
        Station lengths and mark schemes differ between medical schools, so check yours. This is exam practice, not
        clinical guidance.
      </p>
      <MoreToRead links={[{ href: '/guides/osce-station-timing', title: 'How to use eight minutes in an OSCE station' }, { href: '/anatomy/inner-ear', title: 'See the inner ear in 3D' }, { href: '/courses', title: 'Free courses and case studies' }]} />
      <ClosingSection
        title="Practise the next one live"
        text="In a small-group session you can ask why a point scores, and hear how a consultant would say it."
      />
    </>
  );
}
