"use client";

import { NView, NText } from 'nayan-ui/components';
import { ArrowRight } from "@/design/Icons";
import Link from "@/components/helpers/SiteLink";
import { usePathname } from "next/navigation";
import { DocsIntro } from "@/design/Primitives";
import { CARD_INTERACTIVE, H4_CARD } from "@/design/system";
import Sidebar from "@/components/helpers/Sidebar";
import PlatformPills from "@/components/reference/PlatformPills";
import { getMenuItem, getSidebarItems } from "@/services/Utils";
import { COMPONENTS_NAME, platformPageTitle } from "@/services/seo";
import { legacyComponentPlatforms } from "@/services/ui/component-reference";

const Components = () => {
  const pathname = usePathname();
  const component: any = getMenuItem(pathname) || getMenuItem(pathname + "/components");
  const items = getSidebarItems(pathname).filter((item: any) => item.isComponent);

  return (
    <Sidebar title={platformPageTitle(COMPONENTS_NAME, "React")} componentDocumentation>
      <DocsIntro
        lead={component?.description}
        facts={[
          {
            value: String(items.length),
            label: "Components with live examples and attribute tables",
          },
        ]}
      />

      <NView tag="ul" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item: any) => {
          const Icon = item.icon;
          return (
            <NView tag="li" key={item.link}>
              <Link
                href={item.link}
                className={`${CARD_INTERACTIVE} group flex h-full flex-col gap-2 p-4`}
              >
                <PlatformPills platforms={legacyComponentPlatforms(item.link)} />
                <NText tag="span" className="flex items-center gap-2.5">
                  {Icon ? (
                    <Icon className="h-4 w-4 shrink-0 text-accent" />
                  ) : null}
                  <NText tag="span" className={H4_CARD}>{item.title}</NText>
                  <ArrowRight
                    aria-hidden
                    className="ml-auto h-3.5 w-3.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5"
                  />
                </NText>
                <NText tag="span" className="line-clamp-2 text-sm leading-relaxed text-muted">
                  {item.description}
                </NText>
              </Link>
            </NView>
          );
        })}
      </NView>
    </Sidebar>
  );
};

export default Components;
