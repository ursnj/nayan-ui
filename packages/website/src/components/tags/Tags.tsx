import { NView, NText } from 'nayan-ui/components';
import Link from 'next/link';
import { DocsIntro } from '@/design/Primitives';
import { ArrowRight, Atom, BarChart3, Boxes, Clapperboard, Code2, Gamepad2 } from '@/design/Icons';
import { ACCENT_SOFT, BUTTON_SMALL, CARD, H4_CARD } from '@/design/system';
import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import { CHARTS_NAME } from '@/services/seo';
import {
  referenceTopics, taggedCharts, taggedComponents, taggedGameEngine, taggedGames, taggedModules, taggedVideoEditor,
  tagsForReference, type TaggedReference
} from '@/services/ui/reference-tags';

const tagNavigation = {
  title: 'Tags',
  href: '/tags',
  items: [
    { title: 'Tags', description: 'Browse by topic.', link: '/tags' },
    { title: 'Nayan Components', description: 'Component and hook reference.', link: '/components' },
    { title: CHARTS_NAME, description: 'Chart examples and typed configuration.', link: '/charts' },
    { title: 'Nayan Modules', description: 'Engine module reference.', link: '/modules' },
    { title: 'Nayan Game Engine', description: 'Build and render games.', link: '/game-engine' },
    { title: 'Nayan Games', description: 'Browse playable games.', link: '/games' },
    { title: 'Nayan Video Editor', description: 'Edit and export video in the browser.', link: '/video-editor' }
  ]
};

const kinds = {
  component: { label: 'Components', icon: Code2, entries: taggedComponents },
  module: { label: 'Modules', icon: Boxes, entries: taggedModules },
  chart: { label: 'Charts', icon: BarChart3, entries: taggedCharts },
  engine: { label: 'Game Engine', icon: Atom, entries: taggedGameEngine },
  game: { label: 'Games', icon: Gamepad2, entries: taggedGames },
  'video-editor': { label: 'Video Editor', icon: Clapperboard, entries: taggedVideoEditor }
} as const;

function TagEntries({ entries, showTags = false }: { entries: readonly TaggedReference[]; showTags?: boolean }) {
  return (
    <NView tag="ul" className={showTags ? 'space-y-3' : 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3'}>
      {entries.map(({ path, title, description, kind, nativePath }) => {
        const Icon = kinds[kind].icon;
        return (
          <NView tag="li" key={path} className={`${CARD} p-4`}>
            <Link href={path} className="group flex items-center gap-3">
              <NText tag="span" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${ACCENT_SOFT}`}>
                <Icon aria-hidden size={16} />
              </NText>
              <NText tag="span" className={`${H4_CARD} group-hover:text-accent`}>
                {title}
              </NText>
              <ArrowRight aria-hidden className="ml-auto shrink-0 text-muted group-hover:text-accent" size={16} />
            </Link>
            {showTags ? (
              <NView tag="div" className="mt-3">
                <TagsList tags={tagsForReference(path)} />
              </NView>
            ) : (
              <NText tag="p" className="mt-2 text-sm text-muted">
                {description}
              </NText>
            )}
            {nativePath && (
              <Link href={nativePath} className="mt-3 inline-block text-sm text-accent hover:underline">
                React Native docs
              </Link>
            )}
          </NView>
        );
      })}
    </NView>
  );
}

export function TagResults({
  title,
  description,
  guide,
  setup,
  entries
}: {
  title: string;
  description: string;
  guide?: string;
  setup?: { href: string; label: string };
  entries: readonly TaggedReference[];
}) {
  return (
    <Sidebar title={title} reference={tagNavigation}>
      <DocsIntro lead={description} />
      {guide && (
        <NText tag="p" className="mb-6 max-w-3xl leading-relaxed text-muted">
          {guide}
        </NText>
      )}
      {setup && <Link href={setup.href} className={`${BUTTON_SMALL} mb-4 w-fit`}>{setup.label}</Link>}
      {Object.entries(kinds).map(([kind, { label }]) => {
        const matches = entries.filter((entry) => entry.kind === kind);
        return matches.length > 0 && (
          <SubHeader title={label} key={kind}>
            <TagEntries entries={matches} />
          </SubHeader>
        );
      })}
    </Sidebar>
  );
}

export default function Tags() {
  return (
    <Sidebar title="Tags" reference={tagNavigation}>
      <DocsIntro lead="Browse Nayan UI components, modules, charts, game guides, playable games, and video editing workflows by topic." />
      <SubHeader title="Topics">
        <TagsList tags={referenceTopics.filter(({ setup, group }) => !setup && !group)} />
      </SubHeader>
      <SubHeader title="React topics">
        <TagsList tags={referenceTopics.filter(({ setup }) => setup?.href === '/react/installation')} />
      </SubHeader>
      <SubHeader title="React Native topics">
        <TagsList tags={referenceTopics.filter(({ setup }) => setup?.href === '/react-native/installation')} />
      </SubHeader>
      {Object.entries(kinds).map(([kind, { label, entries }]) => (
        <SubHeader title={label} key={kind}>
          <div className="grid gap-3">
            <TagsList tags={referenceTopics.filter(({ group }) => group === kind)} />
            <TagEntries entries={entries} showTags />
          </div>
        </SubHeader>
      ))}
    </Sidebar>
  );
}
