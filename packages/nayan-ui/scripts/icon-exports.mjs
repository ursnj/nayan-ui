import { lucidePaths } from '../src/components/icons/lucide';

export const namedIconOmittedProps = ['name', 'paths', 'viewBox'];
export const namedIconProps = `Omit<NIconProps, ${namedIconOmittedProps.map((name) => `'${name}'`).join(' | ')}>`;
export const iconOutlineType = 'Readonly<{ paths: readonly string[]; viewBox: 24; strokeWidth: 2 }>';

export function readIconExports() {
  const preferred = new Map();
  const icons = Object.entries(lucidePaths).map(([slug, paths]) => {
    const name =
      slug
        .split('-')
        .map((part) => part[0].toUpperCase() + part.slice(1))
        .join('') + 'Icon';
    if (!/^[A-Z][A-Za-z0-9]*Icon$/.test(name)) throw new Error(`Invalid named icon export: ${slug}`);
    const previous = preferred.get(name);
    // Digit-separated Lucide aliases can normalize to the same component name.
    if (previous && JSON.stringify(lucidePaths[previous]) !== JSON.stringify(paths)) {
      throw new Error(`Named icon export collision: ${previous}, ${slug}`);
    }
    if (!previous || slug.length < previous.length) preferred.set(name, slug);
    return { slug, name, paths };
  });
  return { icons, preferred };
}
