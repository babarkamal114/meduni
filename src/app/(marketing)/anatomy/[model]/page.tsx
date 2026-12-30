import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AnatomyViewer } from '@/components/marketing/anatomy-viewer';
import { MoreToRead } from '@/components/marketing/more-to-read';
import { SPECIMENS, type SpecimenId } from '@/components/marketing/specimen/specimens';
import { JsonLd } from '@/components/seo/json-ld';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { breadcrumbs } from '@/lib/seo/schema';

const MODELS: Record<string, { id: SpecimenId; title: string; heading: string; description: string; lead: string }> = {
  heart: {
    id: 'heart',
    title: 'Heart anatomy: free interactive 3D model',
    heading: 'Heart anatomy in 3D',
    description: 'Slice and turn a free 3D heart in your browser. Labelled chambers, great vessels and coronary arteries, with a note on what each one does.',
    lead: 'Slice through the chambers, turn the model, and find the great vessels and coronary arteries.',
  },
  eye: {
    id: 'eye',
    title: 'Eye anatomy: free interactive 3D model',
    heading: 'Eye anatomy in 3D',
    description: 'Slice and turn a free 3D eye in your browser. Labelled cornea, iris, lens, retina, optic nerve and eye muscles, with a note on each.',
    lead: 'Cut through the eye to see the lens, retina and optic nerve, then turn it to find the muscles that move it.',
  },
  'inner-ear': {
    id: 'ear',
    title: 'Inner ear anatomy: free interactive 3D model',
    heading: 'Inner ear anatomy in 3D',
    description: 'Turn and slice a free 3D inner ear in your browser. Labelled semicircular canals, vestibule and cochlea, and how each relates to vertigo.',
    lead: 'See how the three semicircular canals sit against each other, and why it matters when a patient is dizzy.',
  },
  lungs: {
    id: 'lungs',
    title: 'Lung and airway anatomy: free interactive 3D model',
    heading: 'Lung and airway anatomy in 3D',
    description: 'Turn and slice free 3D lungs in your browser. Labelled trachea, carina, main bronchi, lobes and cardiac notch, with a note on each.',
    lead: 'Follow the airway from the trachea to the main bronchi, and compare the two lungs.',
  },
};

interface ModelPageProps {
  params: Promise<{ model: string }>;
}

export async function generateMetadata({ params }: ModelPageProps): Promise<Metadata> {
  const { model } = await params;
  const page = MODELS[model];
  return page ? genMetadata({ title: page.title, description: page.description, url: `/anatomy/${model}` }) : { robots: { index: false } };
}

export default async function ModelPage({ params }: ModelPageProps): Promise<React.ReactElement> {
  const { model } = await params;
  const page = MODELS[model];
  if (!page) notFound();
  const { name, labels } = SPECIMENS[page.id];
  return (
    <>
      <JsonLd data={breadcrumbs([['3D anatomy', '/anatomy'], [name, `/anatomy/${model}`]])} />
      <header className="mu-intro is-tight">
        <div>
          <h1>{page.heading}</h1>
          <p>{page.lead}</p>
        </div>
      </header>
      <AnatomyViewer initial={page.id} />
      <section className="mu-section mu-split">
        <h2>What each part does</h2>
        <dl className="mu-parts">
          {labels.map((label) => (
            <div key={label.id}>
              <dt>{label.name}</dt>
              <dd>{label.note}</dd>
            </div>
          ))}
        </dl>
      </section>
      <p className="mu-note">This is a simplified teaching model. It is not to scale and does not replace an atlas.</p>
      <MoreToRead
        links={[
          ...Object.entries(MODELS)
            .filter(([key]) => key !== model)
            .map(([key, other]) => ({ href: `/anatomy/${key}`, title: other.heading })),
          model === 'inner-ear' ? { href: '/osce-practice', title: 'Practise a vertigo OSCE station' } : { href: '/courses', title: 'Courses and case studies' },
        ]}
      />
    </>
  );
}
