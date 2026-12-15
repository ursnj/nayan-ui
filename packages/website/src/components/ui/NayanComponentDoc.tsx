import Link from '@/components/helpers/SiteLink';
import Sidebar from '@/components/helpers/Sidebar';
import SubHeader from '@/components/helpers/SubHeader';
import TagsList from '@/components/helpers/TagsList';
import { DocsIntro } from '@/design/Primitives';
import { BODY } from '@/design/system';
import ComponentAttributes from '@/components/reference/ComponentAttributes';
import PlatformPills from '@/components/reference/PlatformPills';
import { getMenuItem } from '@/services/Utils';
import { findComponentReference, legacyComponentAlternatives, legacyComponentPlatforms } from '@/services/ui/component-reference';
import { legacyComponentDocumentation } from '@/services/ui/component-documentation';
import { tagsForReference } from '@/services/ui/reference-tags';
import { EngineComponentExample } from './ComponentExamples';

export default function NayanComponentDoc({ path }: { path: string }) {
  const item = getMenuItem(path);
  const slug = path.substring(path.lastIndexOf('/') + 1);
  const alternative = legacyComponentAlternatives[slug as keyof typeof legacyComponentAlternatives];
  const reference = findComponentReference(alternative ?? (slug === 'avatar' ? 'image' : slug));
  const native = path.startsWith('/react-native/');
  const quickstart = native ? '/react-native/installation' : '/react/installation';
  const tags = tagsForReference(path);
  const usage = legacyComponentDocumentation[slug as keyof typeof legacyComponentDocumentation];

  return (
    <Sidebar title={item?.title ?? 'Components'} beforeTitle={<PlatformPills platforms={legacyComponentPlatforms(path)} />} componentDocumentation>
      {item?.description && <DocsIntro lead={item.description} />}
      <EngineComponentExample slug={slug} path={path} />
      {usage && (
        <SubHeader title="Usage guidance">
          <p className={BODY}>{usage}</p>
        </SubHeader>
      )}
      {reference && (
        <>
          <ComponentAttributes symbol={reference.symbol} platform={native ? 'native' : 'web'} />
          <Link href={reference.path} className="mb-3 block text-accent hover:underline">
            Engine reference for {reference.title}
          </Link>
        </>
      )}
      <Link href={quickstart} className="mb-3 block text-accent hover:underline">
        Set up engine components
      </Link>
      {tags.length > 0 && (
        <SubHeader title="Tags">
          <TagsList tags={tags} />
        </SubHeader>
      )}
    </Sidebar>
  );
}
