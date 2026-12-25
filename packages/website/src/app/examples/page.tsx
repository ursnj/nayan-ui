import Link from '@/components/helpers/SiteLink';
import { NText, NView } from 'nayan-ui/components';
import { LOGOS } from '@/components/examples/logo-animation/logos';
import JsonLd from '@/components/helpers/JsonLd';
import ReferenceTags from '@/components/helpers/ReferenceTags';
import Sidebar from '@/components/helpers/Sidebar';
import { ArrowUpRight } from '@/design/Icons';
import { BODY, CARD_INTERACTIVE, LEAD } from '@/design/system';
import { SITE_URL, buildBreadcrumbSchema, buildCollectionSchema, buildPageMetadata } from '@/services/seo';

const page = {
  title: 'Live Examples',
  description: 'Try the themed Nayan UI dashboard, interactive company logos, and Playtura’s procedural animated penguin.',
  path: '/examples',
  ogType: 'website'
};

const examples = [
  {
    title: 'Interactive Dashboard',
    slug: 'dashboard',
    library: 'Nayan UI',
    description: 'Track project status, launch milestones, and budgets in a dashboard with switchable themes.',
    width: 1440,
    height: 715
  },
  {
    title: 'Logo Animation',
    slug: 'logo-animation',
    library: 'Nayan Game Engine',
    description: `Play and rotate 3D animations for ${LOGOS.length} logos, including Microsoft, Google, and Nike.`,
    width: 1120,
    height: 630
  },
  {
    title: 'Penguin Animation',
    slug: 'penguin-animation',
    library: 'Nayan Game Engine',
    description: 'Explore all ten actions of Playtura’s procedural penguin, from walking and sliding to a victory dance.',
    width: 1120,
    height: 630
  },
  {
    title: 'Sculta Penguin Animation',
    slug: 'sculta-penguin',
    library: 'Nayan Game Engine',
    description: 'Animate a penguin with blinking eyes and a moving beak, then rebuild its meshes from editable Sculta recipes.',
    width: 1120,
    height: 630
  }
];

export const metadata = buildPageMetadata(page);

export default function ExamplesPage() {
  return (
    <Sidebar title={page.title}>
      <JsonLd data={[
        buildBreadcrumbSchema([
          { name: 'Home', url: SITE_URL },
          { name: page.title, url: SITE_URL + page.path }
        ]),
        buildCollectionSchema({
          ...page,
          entries: examples.map(({ title, slug }) => ({ title, path: `${page.path}/${slug}` }))
        })
      ]} />
      <NText tag="p" className={`max-w-2xl ${LEAD}`}>
        Explore interactive examples built with Nayan UI and Nayan Game Engine.
      </NText>
      <NView tag="div" className="@container mt-5 mb-9 sm:mt-6 sm:mb-12">
        <ul className="grid gap-4 @[42rem]:grid-cols-2 sm:gap-5">
          {examples.map(({ title, slug, library, description, width, height }) => {
            const featured = slug === 'dashboard';
            return (
              <li key={slug} className={`min-w-0 ${featured ? '@[42rem]:col-span-2' : ''}`}>
                <Link
                  href={`${page.path}/${slug}`}
                  className={`${CARD_INTERACTIVE} group grid h-full overflow-hidden ${featured ? '@[42rem]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]' : 'grid-rows-[auto_1fr]'}`}
                >
                  <div className={`relative overflow-hidden bg-surface-tertiary ${featured ? 'aspect-[2/1]' : 'aspect-video'}`}>
                    <img
                      src={`/examples/${slug}.webp`}
                      alt=""
                      width={width}
                      height={height}
                      loading={featured ? 'eager' : 'lazy'}
                      decoding="async"
                      className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.025] motion-reduce:transition-none"
                    />
                  </div>
                  <div className={`flex min-w-0 flex-col gap-2 p-5 sm:p-6 ${featured ? 'justify-center @[42rem]:p-7' : ''}`}>
                    <p className="text-xs font-medium text-accent">{library}</p>
                    <h2 className={`flex items-start justify-between gap-3 font-semibold tracking-tight ${featured ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'}`}>
                      {title}
                      <ArrowUpRight aria-hidden className="mt-0.5 size-5 shrink-0 text-muted transition-colors group-hover:text-accent" />
                    </h2>
                    <p className={BODY}>{description}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </NView>
      <ReferenceTags path={page.path} />
    </Sidebar>
  );
}
