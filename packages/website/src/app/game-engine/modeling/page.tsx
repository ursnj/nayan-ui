import ModelingLab from '@/components/modeling/ModelingLab';
import Link from '@/components/helpers/SiteLink';
import { CONTAINER, H1, LEAD } from '@/design/system';
import { buildPageMetadata, platformPageTitle } from '@/services/seo';

export const metadata = buildPageMetadata({
  title: platformPageTitle('Procedural Modeling Lab'),
  path: '/game-engine/modeling',
  description: 'Build a nine-part pump in the Nayan Rust engine. Edit the modeling recipe, inspect its parts, and run modeling checks in the browser.'
});

export default function ModelingPage() {
  return (
    <article className={`${CONTAINER} py-8 sm:py-12`}>
      <header className="mb-6">
        <h1 className={H1}>Procedural modeling lab</h1>
        <p className={`${LEAD} mt-3 max-w-2xl`}>
          Nayan UI uses{' '}
          <Link href="https://github.com/wrong-nebula/sculta" className="text-accent underline">
            Sculta
          </Link>{' '}
          for procedural 3D modeling. Build a cutaway pump, inspect its nine parts, and edit and test the recipe in your browser.
        </p>
      </header>
      <ModelingLab />
      <Link href="/modules/modeling" className="mt-5 inline-block text-sm text-accent underline">
        Modeling API reference
      </Link>
    </article>
  );
}
