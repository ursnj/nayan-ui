import ReferenceTags from "@/components/helpers/ReferenceTags";
import JsonLd from "@/components/helpers/JsonLd";
import { NText, NView } from 'nayan-ui/components';
import { LOGOS } from "@/components/examples/logo-animation/logos";
import Link from "next/link";
import { ArrowUpRight, Bird, LayoutGrid } from "@/design/Icons";
import Sidebar from "@/components/helpers/Sidebar";
import { CARD_INTERACTIVE, LEAD, PILL } from "@/design/system";
import { SITE_URL, buildBreadcrumbSchema, buildCollectionSchema, buildPageMetadata } from "@/services/seo";

const page = {
  title: "Live Examples",
  description:
    "Try the themed Nayan UI dashboard, interactive company logos, and Playtura’s procedural animated penguin.",
  path: "/examples",
  ogType: "website",
};

export const metadata = buildPageMetadata(page);

export default function ExamplesPage() {
  return (
    <Sidebar title="Live Examples">
      <JsonLd data={[
        buildBreadcrumbSchema([
          { name: "Home", url: SITE_URL },
          { name: "Live Examples", url: SITE_URL + page.path }
        ]),
        buildCollectionSchema({ ...page, entries: [
          { title: "Interactive Dashboard", path: `${page.path}/dashboard` },
          { title: "Company Logo Animations", path: `${page.path}/logo-animation` },
          { title: "Procedural Penguin Animation", path: `${page.path}/penguin-animation` }
        ] })
      ]} />
      <NText tag="p" className={`mt-4 max-w-2xl ${LEAD}`}>
        Explore interactive examples built with Nayan UI and Nayan Game Engine.
      </NText>
      <NView tag="div" className="mt-6 grid gap-6 lg:grid-cols-2">
        <Link
          href="/examples/dashboard"
          className={`${CARD_INTERACTIVE} group grid overflow-hidden sm:grid-cols-2 lg:col-span-2`}
        >
          <NView tag="div" aria-hidden className="grid min-h-44 place-items-center overflow-hidden bg-surface-tertiary px-8 pt-6">
            <NView tag="div" className="w-full max-w-72 self-end rounded-t-xl border border-border bg-surface p-3 shadow-lg transition-transform group-hover:-translate-y-1">
              <NView tag="div" className="mb-2 flex items-center gap-2">
                <LayoutGrid className="size-4 text-accent" />
                <NView tag="div" className="h-2 w-16 rounded bg-default" />
              </NView>
              <NView tag="div" className="mb-2 grid grid-cols-3 gap-2">
                {[0, 1, 2].map((tile) => <NView tag="div" key={tile} className="h-7 rounded-md bg-surface-secondary" />)}
              </NView>
              <NView tag="div" className="flex h-16 items-end justify-around gap-2 rounded-md border border-border bg-background p-2">
                {[36, 54, 46, 68, 62, 82, 94].map((height) => (
                  <NView tag="div" key={height} className="w-full max-w-5 rounded-t bg-accent/65" style={{ height: `${height}%` }} />
                ))}
              </NView>
            </NView>
          </NView>
          <NView tag="div" className="self-center space-y-3 p-6">
            <NText tag="span" className={PILL}>Nayan UI</NText>
            <NText tag="h2" className="flex items-center justify-between text-lg font-semibold text-foreground">
              Interactive Dashboard <ArrowUpRight aria-hidden className="size-5 text-muted" />
            </NText>
            <NText tag="p" className="text-sm leading-relaxed text-muted">
              Track project status, launch milestones, and budgets in a dashboard with switchable themes.
            </NText>
          </NView>
        </Link>
        <Link
          href="/examples/logo-animation"
          className={`${CARD_INTERACTIVE} group overflow-hidden`}
        >
          <NView tag="div" className="flex h-60 items-center justify-center bg-[#0B1020]">
            <NView tag="div"
              aria-hidden
              className="grid grid-cols-2 gap-2 transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none"
            >
              {["#F25022", "#7FBA00", "#00A4EF", "#FFB900"].map((color) => (
                <NText tag="span" key={color} style={{ backgroundColor: color }} className="h-14 w-14" />
              ))}
            </NView>
          </NView>
          <NView tag="div" className="space-y-3 p-6">
            <NText tag="span" className={PILL}>Game Engine</NText>
            <NText tag="h2" className="flex items-center justify-between text-lg font-semibold text-foreground">
              Logo Animation <ArrowUpRight aria-hidden className="h-5 w-5 text-muted" />
            </NText>
            <NText tag="p" className="text-sm leading-relaxed text-muted">
              Animate {LOGOS.length} famous logos, including Microsoft, Google, Cisco, and Nike,
              with 3D shapes and Nayan Game Engine.
            </NText>
          </NView>
        </Link>
        <Link
          href="/examples/penguin-animation"
          className={`${CARD_INTERACTIVE} group overflow-hidden`}
        >
          <NView tag="div"
            aria-hidden
            className="relative flex h-60 items-center justify-center overflow-hidden bg-sky-500/10"
          >
            <NView tag="div"
              className="absolute inset-0 opacity-10"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(115deg, transparent 0 35px, #0284c7 36px 45px, transparent 46px 82px)",
              }}
            />
            <Bird
              className="relative h-28 w-28 text-sky-600 transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none dark:text-sky-400"
              strokeWidth={1.2}
            />
          </NView>
          <NView tag="div" className="space-y-3 p-6">
            <NText tag="span" className={PILL}>Game Engine</NText>
            <NText tag="h2" className="flex items-center justify-between text-lg font-semibold text-foreground">
              Penguin Animation <ArrowUpRight aria-hidden className="h-5 w-5 text-muted" />
            </NText>
            <NText tag="p" className="text-sm leading-relaxed text-muted">
              Meet the procedural penguin from Playtura. Explore all ten actions, including walking,
              running, jumping, sliding, punches, and a victory dance.
            </NText>
          </NView>
        </Link>
      </NView>
      <ReferenceTags path={page.path} />
    </Sidebar>
  );
}
