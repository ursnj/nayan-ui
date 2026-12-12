"use client";

import { ReactNode, useMemo, useRef, useState } from "react";
import { Code2, Menu, Search, X } from "@/design/Icons";
import { NInput, NPress, NText, NView } from "nayan-ui/components";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Breadcrumb } from "@/design/Primitives";
import { CONTAINER, H1 } from "@/design/system";
import { getSidebarItems, type SidebarItem } from "@/services/Utils";
import { resolvePagePath } from "@/services/site-routes";
import { sidebarItemIcon } from "./sidebar-icons";

interface Props {
  title?: string;
  beforeTitle?: ReactNode;
  componentDocumentation?: boolean;
  reference?: { title: string; href: string; items: SidebarItem[]; currentPath?: string };
  children: ReactNode;
}

/** Names the section a docs path belongs to, for the breadcrumb. */
const SECTION_LABELS: Record<string, string> = {
  react: "React",
  "react-native": "React Native",
  games: "Nayan Games",
  "game-engine": "Nayan Game Engine",
  tools: "Tools",
};

const playgroundItem: SidebarItem = {
  title: "Playground",
  description: "Write engine code and run it live in the browser",
  link: "/playground",
  icon: Code2
};

const browsePagesClass = "inline-flex flex-row items-center gap-2 rounded-lg border border-default bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-default/50";

function SidebarLink({ item, active, onNavigate }: { item: SidebarItem; active?: boolean; onNavigate?: () => void }) {
  const Icon = sidebarItemIcon(item);
  return (
    <Link
      href={item.link}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13px] transition-colors ${
        active ? "bg-accent/10 font-semibold text-accent" : "text-muted hover:bg-default/50 hover:text-foreground"
      }`}
    >
      <Icon aria-hidden className={`h-4 w-4 shrink-0 transition-colors ${active ? "text-accent" : "text-muted/60 group-hover:text-foreground"}`} />
      <NText tag="span" className="truncate">{item.title}</NText>
    </Link>
  );
}

/** Give landing pages access to section navigation without reducing their content width. */
export function LandingSidebar({ sections }: { sections: [title: string, link: string][] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <NView tag="div" className={`${CONTAINER} pt-3`}>
      <NPress onPress={() => dialog.current?.showModal()} aria-haspopup="dialog" aria-controls="landing-sidebar" className={browsePagesClass}>
        <Menu aria-hidden className="h-4 w-4" />
        Browse pages
      </NPress>
      <NView
        tag="dialog"
        ref={dialog}
        id="landing-sidebar"
        aria-labelledby="landing-sidebar-title"
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}
        className="fixed inset-y-0 left-0 right-auto m-0 h-full max-h-none w-64 max-w-[85vw] border-r border-border bg-surface p-0 text-foreground backdrop:bg-black/50"
      >
        <NView tag="div" className="p-3">
          <NView tag="div" className="mb-2 flex items-center justify-between border-b border-border pb-2">
            <NText tag="h2" id="landing-sidebar-title" className="px-2.5 text-sm font-semibold">Page navigation</NText>
            <NPress onPress={close} aria-label="Close page navigation" className="rounded-lg p-2 hover:bg-default/50">
              <X aria-hidden className="h-4 w-4" />
            </NPress>
          </NView>
          <NView tag="nav" aria-label="Page navigation">
            <SidebarLink item={playgroundItem} onNavigate={close} />
            {sections.map(([title, link]) => <SidebarLink key={link} item={{ title, link, description: "" }} onNavigate={close} />)}
          </NView>
        </NView>
      </NView>
    </NView>
  );
}

/** Counts the non-heading items that belong to a heading (until the next heading). */
const countChildren = (items: SidebarItem[], headingIndex: number) => {
  let count = 0;
  for (let i = headingIndex + 1; i < items.length; i++) {
    if (items[i].isHeading) break;
    count++;
  }
  return count;
};

const SidebarNav = ({
  items,
  allItems,
  pathname,
  query,
  setQuery,
  onNavigate,
}: {
  items: SidebarItem[];
  allItems: SidebarItem[];
  pathname: string;
  query: string;
  setQuery: (q: string) => void;
  onNavigate?: () => void;
}) => (
  <>
    <NView tag="div" className="border-b border-border p-3">
      <NView tag="label" className="relative block">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
        />
        <NInput
          type="search"
          accessibilityLabel="Filter pages"
          value={query}
          onChangeText={setQuery}
          placeholder="Filter pages…"
          className="site-docs-filter [&::-webkit-search-cancel-button]:[appearance:none] w-full rounded-lg border border-default bg-background py-1.5 pl-8 pr-8 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent/60"
        />
        {query ? (
          <NPress
            onPress={() => setQuery("")}
            aria-label="Clear filter"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted transition-colors hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </NPress>
        ) : null}
      </NView>
    </NView>

    <NView
      tag="div"
      className="site-docs-list overflow-y-auto p-3 [overscroll-behavior-y:contain] [scrollbar-width:thin] max-h-[calc(100dvh_-_var(--site-header-height)_-_5.25rem)]"
    >
      {items.length === 0 ? (
        <NText tag="p" className="px-2 py-6 text-center text-xs text-muted">
          Nothing matches &ldquo;{query}&rdquo;.
        </NText>
      ) : (
        items.map((item, index) => {
          if (item.isHeading) {
            const Icon = sidebarItemIcon(item);
            const childCount = countChildren(allItems, allItems.indexOf(item));
            return (
              <NView tag="div"
                key={item.link || `heading-${index}`}
                className="flex items-center justify-between px-2.5 pb-1 pt-3 first:pt-0"
              >
                <NText tag="span" className="flex min-w-0 items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <Icon aria-hidden className="h-3.5 w-3.5 shrink-0" />
                  {item.navTitle ?? item.title}
                </NText>
                {childCount > 0 ? (
                  <NText tag="span" className="rounded-full bg-default/60 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted">
                    {childCount}
                  </NText>
                ) : null}
              </NView>
            );
          }

          return <SidebarLink key={item.link} item={item} active={pathname === item.link} onNavigate={onNavigate} />;
        })
      )}
    </NView>
  </>
);

const Sidebar = (props: Props) => {
  const routePath = usePathname();
  const pathname = props.reference?.currentPath ?? resolvePagePath(routePath);
  const referenceItems = props.reference?.items;
  const sidebarItems = useMemo(() => [playgroundItem, ...(referenceItems ?? getSidebarItems(pathname))], [referenceItems, pathname]);
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const items = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return sidebarItems;

    const matched = sidebarItems.filter(
      (item) => !item.isHeading && item.title.toLowerCase().includes(term),
    );
    return sidebarItems.filter((item) => {
      if (!item.isHeading) return matched.includes(item);
      const start = sidebarItems.indexOf(item);
      for (let i = start + 1; i < sidebarItems.length; i++) {
        if (sidebarItems[i].isHeading) break;
        if (matched.includes(sidebarItems[i])) return true;
      }
      return false;
    });
  }, [query, sidebarItems]);

  const section = pathname.split("/")[1];
  const sectionLabel = props.reference?.title ?? SECTION_LABELS[section];

  const breadcrumb: { label: string; href?: string }[] = [{ label: "Home", href: "/" }];
  // A section's own landing page (e.g. "Nayan Game Engine" at /game-engine) shows its title once.
  if (sectionLabel && sectionLabel !== props.title)
    breadcrumb.push({ label: sectionLabel, href: props.reference?.href ?? `/${section}` });
  if (props.title) breadcrumb.push({ label: props.title });

  return (
    <NView tag="div" className={`mx-auto w-full max-w-[82rem] p-3${props.componentDocumentation ? " component-documentation [max-width:78rem] [padding:1.5rem_1rem] [&_.browser-frame-dots_>_span]:[background:var(--default)] [&_.site-docs-heading_h1]:[font-size:clamp(1.875rem,_3vw,_2.25rem)] [&_.site-docs-heading_h1]:[letter-spacing:-0.045em] lg:[&_>_div]:[grid-template-columns:17.5rem_minmax(0,_1fr)] lg:[&_>_div]:[gap:2rem]" : ""}`}>
      <NView tag="div" className="grid grid-cols-1 gap-3 md:grid-cols-[13rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)]">
        {/* Desktop sidebar */}
        <NView tag="nav" aria-label="Documentation" className="hidden md:block">
          <NView
            tag="div"
            className="site-docs-navigation sticky rounded-xl border border-border bg-surface top-[calc(var(--site-header-height)_+_0.75rem)]"
          >
            <SidebarNav
              items={items}
              allItems={sidebarItems}
              pathname={pathname}
              query={query}
              setQuery={setQuery}
            />
          </NView>
        </NView>

        <NView tag="div" className="content grid min-w-0 grid-cols-1 content-start gap-3">
          {/* Mobile sidebar toggle */}
          <NView tag="div" className="md:hidden">
            <NPress
              onPress={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              className={browsePagesClass}
            >
              <Menu className="h-4 w-4" />
              Browse pages
            </NPress>
          </NView>

          {/* Mobile sidebar drawer */}
          {mobileOpen ? (
            <NView tag="nav"
              aria-label="Documentation"
              className="rounded-xl border border-border bg-surface md:hidden"
            >
              <SidebarNav
                items={items}
                allItems={sidebarItems}
                pathname={pathname}
                query={query}
                setQuery={setQuery}
                onNavigate={() => setMobileOpen(false)}
              />
            </NView>
          ) : null}

          <NView tag="header" className="site-docs-heading grid gap-3">
            <Breadcrumb items={breadcrumb} className="" />
            {props.beforeTitle}
            {props.title && <NText tag="h1" className={H1}>{props.title}</NText>}
          </NView>
          <NView tag="div">{props.children}</NView>
        </NView>
      </NView>
    </NView>
  );
};

export default Sidebar;
