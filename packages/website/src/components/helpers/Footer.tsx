import Link from '@/components/helpers/SiteLink';
import { NImage, NText, NView } from 'nayan-ui/components';
import { ArrowUpRight, BookOpen, Code2, Link2, Map } from '@/design/Icons';
import { SectionDivider } from '@/design/Primitives';
import { CONTAINER } from '@/design/system';
import { REPO_URL } from '@/services/seo';

const GROUPS = [
  {
    title: 'Documentation',
    icon: BookOpen,
    links: [
      { label: 'Components', href: '/components' },
      { label: 'Modules', href: '/modules' },
      { label: 'Charts', href: '/charts' },
      { label: 'Game Engine', href: '/game-engine' },
      { label: 'Topics and tags', href: '/tags' }
    ]
  },
  {
    title: 'Guides',
    icon: Code2,
    links: [
      { label: 'React installation', href: '/react/installation' },
      { label: 'React components', href: '/react/components' },
      { label: 'React Native installation', href: '/react-native/installation' },
      { label: 'React Native components', href: '/react-native/components' }
    ]
  },
  {
    title: 'Explore',
    icon: Map,
    links: [
      { label: 'Playground', href: '/playground' },
      { label: 'Games', href: '/games' },
      { label: 'Video Editor', href: '/video-editor' },
      { label: 'Developer Tools', href: '/tools' },
      { label: 'Sitemap generator', href: '/tools/sitemap-generator' },
      { label: 'Robots.txt generator', href: '/tools/robots-generator' }
    ]
  },
  {
    title: 'Quick links',
    icon: Link2,
    links: [
      { label: 'npm (nayan-ui)', href: 'https://www.npmjs.com/package/nayan-ui' },
      { label: 'GitHub', href: REPO_URL },
      { label: 'Nayan UI website', href: '/' },
      { label: 'Contribute', href: '/contributions' },
      { label: 'Report an issue', href: `${REPO_URL}/issues` }
    ]
  }
];

const linkClass = 'rounded-sm text-sm leading-snug text-muted transition-colors hover:text-accent hover:underline';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <NView tag="footer" className="site-footer [background:radial-gradient(ellipse_at_6%_6%,_color-mix(in_srgb,_var(--accent)_10%,_transparent),_transparent_66%),_var(--surface-secondary)]">
      <SectionDivider />
      <NView tag="div" className={`${CONTAINER} py-8 sm:py-12`}>
        <NView tag="div" className="grid gap-8 lg:grid-cols-[minmax(12rem,1fr)_minmax(0,3fr)] lg:gap-10">
          <NView tag="div">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <NImage src="/logo.webp" alt="" width={32} height={32} className="h-8 w-8 object-contain" loading="lazy" />
              <NText tag="span" className="text-lg font-bold tracking-[-0.045em] text-foreground">Nayan UI</NText>
            </Link>

            <NText tag="p" className="mt-3 max-w-[32ch] text-sm leading-relaxed text-muted">
              Open source tools for building interfaces and 3D games with React and React Native.
            </NText>
          </NView>

          <NView tag="div" className="grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-6 md:grid-cols-4">
            {GROUPS.map(({ title, icon: Icon, links }) => (
              <NView tag="nav" key={title} aria-label={`Footer ${title.toLowerCase()}`}>
                <NText tag="h2" className="mb-2.5 flex items-start gap-1.5 text-sm font-semibold leading-snug text-foreground">
                  <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  {title}
                </NText>
                <NView tag="ul" className="grid gap-1.5">
                  {links.map(({ href, label }) => {
                    const external = href.startsWith('https://');

                    return (
                      <NView tag="li" key={href}>
                        <Link
                          href={href}
                          target={external ? '_blank' : undefined}
                          rel={external ? 'noopener noreferrer' : undefined}
                          className={`${linkClass} inline-flex min-h-6 items-center gap-1`}
                        >
                          {label}
                          {external && <ArrowUpRight aria-hidden className="h-3 w-3 shrink-0" />}
                        </Link>
                      </NView>
                    );
                  })}
                </NView>
              </NView>
            ))}
          </NView>
        </NView>

        <NView
          tag="div"
          className="mt-8 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-border pt-4 text-sm text-muted sm:mt-10"
        >
          <NView tag="div" className="flex items-center gap-3">
            <NText tag="p">© {year} Nayan UI</NText>
            <NText tag="span" aria-hidden>·</NText>
            <Link href={`${REPO_URL}/blob/main/packages/nayan-ui/LICENSE`} target="_blank" rel="noopener noreferrer" className={linkClass}>
              MIT License
            </Link>
          </NView>
          <NText tag="p">
            Developed by <NText tag="span" className="font-medium text-foreground">Niranjan Devasani</NText>
          </NText>
        </NView>
      </NView>
    </NView>
  );
};

export default Footer;
