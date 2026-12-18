import { memberName } from './models';
import type { Connection, Thread } from './inbox';

export const connectionLabel: Record<Connection, string> = {
  online: 'Connected',
  offline: 'Reconnecting…',
  connecting: 'Connecting…'
};

export const chatFilters = [
  { id: 'all', label: 'All chats' },
  { id: 'unread', label: 'Unread' }
] as const;

export type ChatFilter = (typeof chatFilters)[number]['id'];

export function filterThreads(threads: readonly Thread[], search: string, filter: ChatFilter) {
  const query = search.trim().toLowerCase();
  return threads.filter(
    (thread) =>
      (filter !== 'unread' || thread.unread > 0) &&
      (!query || thread.display.name.toLowerCase().includes(query) || thread.last?.body.toLowerCase().includes(query))
  );
}

export function threadPreview(thread: Thread, account: string) {
  if (!thread.last) return 'No messages yet';
  if (thread.last.deleted) return 'Message deleted';
  const prefix = thread.last.sender === account ? 'You: ' : thread.room.name ? memberName(thread.room, thread.last.sender).split(' ')[0] + ': ' : '';
  return prefix + thread.last.body;
}

export function startsDay(time: number, previous?: number) {
  return previous === undefined || new Date(previous).toDateString() !== new Date(time).toDateString();
}
