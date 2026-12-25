import ScultaPenguin from '@/components/examples/sculta-penguin/ScultaPenguin';
import JsonLd from '@/components/helpers/JsonLd';
import ReferenceTags from '@/components/helpers/ReferenceTags';
import Sidebar from '@/components/helpers/Sidebar';
import Link from '@/components/helpers/SiteLink';
import { LEAD } from '@/design/system';
import { SITE_URL, buildBreadcrumbSchema, buildPageMetadata, buildTechArticleSchema, engineAbout } from '@/services/seo';

const page = {
  title: 'Sculta Penguin Animation',
  description:
    'Animate a penguin built from editable Sculta recipes in Nayan’s Rust engine. Try ten animations and rebuild its plumage, beak, flippers and webbed feet in the browser.',
  path: '/examples/sculta-penguin'
};

export const metadata = buildPageMetadata(page);

export default function ScultaPenguinPage() {
  return (
    <Sidebar title={page.title}>
      <JsonLd
        data={[
          buildBreadcrumbSchema([
            { name: 'Home', url: SITE_URL },
            { name: 'Live Examples', url: `${SITE_URL}/examples` },
            { name: page.title, url: SITE_URL + page.path }
          ]),
          buildTechArticleSchema({ ...page, url: SITE_URL + page.path, about: engineAbout })
        ]}
      />
      <p className={`mb-7 max-w-2xl ${LEAD}`}>
        A procedural penguin built from editable Sculta recipes. Try its animations, make it blink or open its beak, and orbit the model to see how
        its face moves.
      </p>
      <ScultaPenguin />
      <p className="mt-6 text-sm text-muted">
        Each mesh keeps its authored origin so the flippers and feet rotate around their animation joints.{' '}
        <Link href="/modules/modeling" className="text-accent underline">
          Read the modeling API reference.
        </Link>
      </p>
      <ReferenceTags path={page.path} />
    </Sidebar>
  );
}
