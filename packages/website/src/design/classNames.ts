const classGroup = (name: string) => {
  const prefix = name.match(/^(.*:)?([^:]+)$/);
  if (!prefix) return name;
  const [, variant = '', utility = ''] = prefix;
  const size = /^text-(?:xs|sm|base|lg|xl|[2-9]xl|\[(?:[\d.]+(?:px|rem|em)|length:.*)\])$/.test(utility);
  const group = size ? 'text-size' :
    /^(?:h|w|min-h|min-w|max-h|max-w|p[xytrbl]?|m[xytrbl]?|gap(?:-[xy])?|rounded|opacity)-/.exec(utility)?.[0];
  return group ? variant + group : name;
};

export function cn(...values: (string | false | null | undefined)[]): string {
  const classes = new Map<string, string>();
  for (const value of values) {
    if (!value) continue;
    for (const name of value.trim().split(/\s+/)) classes.set(classGroup(name), name);
  }
  return [...classes.values()].join(' ');
}
