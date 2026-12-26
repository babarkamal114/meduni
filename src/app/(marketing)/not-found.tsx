import { MoreToRead } from '@/components/marketing/more-to-read';
import { PageIntro } from '@/components/marketing/page-intro';
import { LinkButton } from '@/components/marketing/link-button';

export default function NotFound(): React.ReactElement {
  return (
    <>
      <PageIntro title="We could not find that page" lead="It may have moved, or the link may be wrong." plate="inner-ear">
        <LinkButton href="/" label="Go to the home page" />
      </PageIntro>
      <MoreToRead
        title="Try one of these"
        links={[
          { href: '/webinars', title: 'Live webinars' },
          { href: '/courses', title: 'Free courses and case studies' },
          { href: '/osce-practice', title: 'OSCE practice' },
        ]}
      />
    </>
  );
}
