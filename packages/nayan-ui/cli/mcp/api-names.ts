const identifier = '[A-Za-z_$][A-Za-z0-9_$]*';
const memberKey = '[A-Za-z_$][A-Za-z0-9_$-]*';

export const apiOwnerPattern = new RegExp(`^${identifier}$`);
export const apiMemberPattern = new RegExp(`^${memberKey}$`);
export const apiNamePattern = new RegExp(String.raw`^(${identifier})(?:\.(${memberKey})|\["(${memberKey})"\]|\['(${memberKey})'\])?(?:\(\))?$`);

export function parseApiName(value: string) {
  const match = apiNamePattern.exec(value);
  if (!match) return undefined;
  const [, owner, dotted, doubleQuoted, singleQuoted] = match;
  return { owner: owner!, member: dotted ?? doubleQuoted ?? singleQuoted };
}
