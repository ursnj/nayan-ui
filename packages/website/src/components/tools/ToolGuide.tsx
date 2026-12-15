import { NText, NView } from 'nayan-ui/components';
import Link from '@/components/helpers/SiteLink';
import SubHeader from '@/components/helpers/SubHeader';
import { CARD, CARD_INTERACTIVE, H4_CARD } from '@/design/system';
import { getMenuItem } from '@/services/Utils';
import { toolGuides, type ToolSlug } from '@/services/tool-guides';

export default function ToolGuide({ slug }: { slug: ToolSlug }) {
  const { steps, example, related } = toolGuides[slug];
  return (
    <>
      <SubHeader title="Steps and example" id="tool-workflow">
        <NView tag="ol" className="mb-4 grid list-decimal gap-2 pl-5 text-sm text-muted">
          {steps.map((step) => (
            <NText tag="li" key={step}>
              {step}
            </NText>
          ))}
        </NView>
        <NView className={`${CARD} p-4`}>
          <NText tag="h3" className={H4_CARD}>
            Example
          </NText>
          <NText tag="p" className="mt-1 text-sm text-muted">
            {example}
          </NText>
        </NView>
      </SubHeader>
      <SubHeader title="Related tools">
        <NView tag="ul" className="grid gap-3 sm:grid-cols-2">
          {related.map((relatedSlug) => {
            const item = getMenuItem(`/tools/${relatedSlug}`);
            if (!item) return null;
            const guide = toolGuides[relatedSlug];
            return (
              <NView tag="li" key={item.link}>
                <Link href={item.link} className={`${CARD_INTERACTIVE} block h-full p-4`}>
                  <NText tag="h3" className={H4_CARD}>
                    {item.title}
                  </NText>
                  <NText tag="p" className="mt-1 text-sm text-muted">
                    {guide.description}
                  </NText>
                </Link>
              </NView>
            );
          })}
        </NView>
      </SubHeader>
    </>
  );
}
