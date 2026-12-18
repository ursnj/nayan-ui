export interface Account {
  id: string;
  name: string;
  bio: string;
}
export interface Room {
  id: string;
  name: string | null;
  members: (Account & { online: boolean; readSequence: number })[];
  unread: number;
  last: Pick<ChatMessage, "id" | "sender" | "body" | "sentAt" | "deleted"> | null;
}
export interface ChatMessage {
  id: string;
  roomId: string;
  sender: string;
  body: string;
  sentAt: number;
  sequence: number;
  editedAt: number | null;
  deleted: boolean;
  reply: { id: string; body: string; sender: string } | null;
}

const colors = [
  ['#d9e9fb', '#254b7a'],
  ['#e5dcfa', '#563d83'],
  ['#f8e1d3', '#874024'],
  ['#f6dfe8', '#853c57'],
  ['#dbece5', '#245e4d'],
  ['#f6e9c9', '#77521a']
] as const;

export function avatar(name: string, id = name) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0]?.toUpperCase() ?? '')
    .join('');
  const [color, ink] = colors[Array.from(id).reduce((sum, letter) => sum + letter.codePointAt(0)!, 0) % colors.length];
  return { name, initials, color, ink };
}

export function roomDisplay(room: Room, account: string) {
  if (room.name) return avatar(room.name, room.id);
  const peer = room.members.find((member) => member.id !== account);
  return avatar(peer?.name ?? 'Conversation', peer?.id ?? room.id);
}

export function memberName(room: Room, id: string) {
  return room.members.find((member) => member.id === id)?.name ?? id;
}
