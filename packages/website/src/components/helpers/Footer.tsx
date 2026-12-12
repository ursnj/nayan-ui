import { Github, Package } from '@/design/Icons';
import Link from 'next/link';
import { NImage, NText, NView } from 'nayan-ui/components';
import { SectionDivider } from '@/design/Primitives';
import { CONTAINER, PILL_INTERACTIVE } from '@/design/system';
import { REPO_URL } from '@/services/seo';

const GROUPS = [
  {
    title: 'Documentation',
    links: [
      { label: 'Game Engine', href: '/game-engine' },
      { label: 'Components', href: '/components' },
      { label: 'Modules', href: '/modules' },
      { label: 'Playground', href: '/playground' },
      { label: 'React installation', href: '/react/installation' },
      { label: 'React components', href: '/react/components' },
      { label: 'React Native installation', href: '/react-native/installation' },
      { label: 'React Native components', href: '/react-native/components' },
      { label: 'Component and module tags', href: '/tags' }
    ]
  },
  {
    title: 'Explore',
    links: [
      { label: 'Video Editor', href: '/video-editor' },
      { label: 'Games', href: '/games' },
      { label: 'Tools', href: '/tools' },
      { label: 'Sitemap generator', href: '/tools/sitemap-generator' },
      { label: 'Robots.txt generator', href: '/tools/robots-generator' }
    ]
  },
  {
    title: 'Project',
    links: [
      { label: 'Contributing', href: '/contributions' },
      { label: 'GitHub', href: REPO_URL, external: true }
    ]
  }
];

const PACKAGES = [
  { label: 'nayan-ui', href: 'https://www.npmjs.com/package/nayan-ui' },
  { label: 'cli', href: 'https://www.npmjs.com/package/@nayan-ui/cli' },
  { label: 'ai', href: 'https://www.npmjs.com/package/@nayan-ui/ai' }
];

const linkClass = 'text-sm text-muted transition-colors hover:text-accent';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <NView tag="footer" className="site-footer [background:radial-gradient(ellipse_at_6%_6%,_color-mix(in_srgb,_var(--accent)_10%,_transparent),_transparent_66%),_var(--surface-secondary)]">
      <SectionDivider />
      <NView tag="div" className={`${CONTAINER} py-14`}>
        <NView tag="div" className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-8">
          <NView tag="div" className="sm:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <NImage src="/logo.webp" alt="" width={32} height={32} className="h-8 w-8 object-contain" loading="lazy" />
              <NText tag="span" className="text-lg font-bold tracking-[-0.045em] text-foreground">Nayan UI</NText>
            </Link>

            <NText tag="p" className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              Open source tools for building interfaces and 3D games with React and React Native.
            </NText>

            <NView tag="div" className="mt-5">
              <NText tag="p" className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                <Package aria-hidden className="h-3.5 w-3.5" />
                On npm
              </NText>
              <NView tag="ul" className="flex flex-wrap gap-1.5">
                {PACKAGES.map((pkg) => (
                  <NView tag="li" key={pkg.label}>
                    <Link href={pkg.href} target="_blank" rel="noopener noreferrer" className={`${PILL_INTERACTIVE} font-mono`}>
                      {pkg.label}
                    </Link>
                  </NView>
                ))}
              </NView>
            </NView>

            <Link
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-lg border border-default bg-surface px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-default/50"
            >
              <Github aria-hidden className="h-4 w-4" />
              Star on GitHub
            </Link>
          </NView>

          {GROUPS.map((group) => (
            <NView tag="nav" key={group.title} aria-label={`Footer ${group.title.toLowerCase()}`}>
              <NText tag="h2" className="mb-3 text-xs font-semibold uppercase tracking-wider text-foreground">
                {group.title}
              </NText>
              <NView tag="ul" className="space-y-2.5">
                {group.links.map((link) => (
                  <NView tag="li" key={link.href}>
                    <Link href={link.href} {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={linkClass}>
                      {link.label}
                    </Link>
                  </NView>
                ))}
              </NView>
            </NView>
          ))}
        </NView>

        <NView
          tag="div"
          className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-default pt-6 text-sm text-muted sm:flex-row"
        >
          <NText tag="p">© {year} Nayan UI</NText>
          <NView tag="div" className="flex items-center gap-4">
            <Link href={REPO_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
              MIT License
            </Link>
            <NText tag="span" aria-hidden>·</NText>
            <NText tag="p">Made in India</NText>
          </NView>
        </NView>
      </NView>
    </NView>
  );
};

export default Footer;
