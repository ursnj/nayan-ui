import {
  chatFilters,
  clockTime,
  connectionLabel,
  dayLabel,
  filterThreads,
  avatar,
  memberName,
  useIdentityForm,
  startsDay,
  threadPreview,
  threadTime,
  useInbox,
  type ChatFilter,
  type Thread
} from '@relay-chat/shared';
import { ArrowLeft, CheckCheck, ChevronDown, Clock3, MessageCircle, Plus, Search, Send, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { createRoot } from 'react-dom/client';
import './chat.css';

const endpoint = import.meta.env.VITE_CHAT_SERVER_URL || 'http://127.0.0.1:4318';

function Avatar({ person, size = 46 }: { person: { initials: string; color: string; ink: string }; size?: number }) {
  return (
    <span className="avatar" aria-hidden="true" style={{ width: size, height: size, background: person.color, color: person.ink }}>
      {person.initials}
    </span>
  );
}

function App() {
  const [opened, setOpened] = useState(false);
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 721px)').matches);
  const inbox = useInbox(endpoint, opened || wide);
  const form = useIdentityForm(inbox.authenticate);
  const [usernames, setUsernames] = useState('');
  const [groupName, setGroupName] = useState('');
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ChatFilter>('all');
  const [panel, setPanel] = useState<'account' | 'new' | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const transcript = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const conversation = inbox.conversation;
  const last = inbox.messages.at(-1)?.id;
  const list = filterThreads(inbox.threads, search, filter);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 721px)');
    const change = () => setWide(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    const view = transcript.current;
    if (view) view.scrollTop = view.scrollHeight;
  }, [last, opened, conversation?.room.id]);

  useEffect(() => {
    if (panel && !dialog.current?.open) dialog.current?.showModal();
    if (!panel && dialog.current?.open) dialog.current.close();
  }, [panel]);

  function open(thread: Thread) {
    setDraft('');
    setPanel(null);
    setOpened(true);
    inbox.selectRoom(thread.room.id);
  }

  async function send(event?: FormEvent) {
    event?.preventDefault();
    if (sending || !draft.trim()) return;
    setSending(true);
    if (await inbox.send(draft)) setDraft('');
    setSending(false);
  }

  function enter(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  async function createChat(event: FormEvent) {
    event.preventDefault();
    if (creating || !usernames.trim()) return;
    setCreating(true);
    if (await inbox.createConversation(usernames, groupName)) {
      setUsernames('');
      setGroupName('');
      setDraft('');
      setPanel(null);
      setOpened(true);
    }
    setCreating(false);
  }

  if (!inbox.user)
    return (
      <main className="auth">
        <form
          className="auth-card"
          onSubmit={(event) => {
            event.preventDefault();
            void form.submit();
          }}
        >
          <div className="auth-brand">
            <span className="brand-mark">
              <MessageCircle size={22} />
            </span>{' '}
            Relay Chat
          </div>
          <h1>{form.register ? 'Create your account' : 'Sign in'}</h1>
          {form.register && (
            <label>
              Display name
              <input
                required
                maxLength={60}
                autoComplete="name"
                value={form.credentials.name}
                onChange={(event) => form.change('name', event.target.value)}
              />
            </label>
          )}
          <label>
            Username
            <input
              required
              maxLength={32}
              autoCapitalize="none"
              autoComplete="username"
              value={form.credentials.username}
              onChange={(event) => form.change('username', event.target.value)}
            />
          </label>
          <label>
            Password
            <input
              required
              minLength={12}
              maxLength={128}
              type="password"
              autoComplete={form.register ? 'new-password' : 'current-password'}
              value={form.credentials.password}
              onChange={(event) => form.change('password', event.target.value)}
            />
          </label>
          {inbox.problem && (
            <p className="problem" role="alert">
              {inbox.problem}
            </p>
          )}
          <button className="primary action" type="submit" disabled={form.busy}>
            {form.register ? 'Create account' : 'Sign in'}
          </button>
          <button className="action subtle-action" type="button" onClick={form.toggle}>
            {form.register ? 'Back to sign in' : 'Create an account'}
          </button>
        </form>
      </main>
    );
  const profile = avatar(inbox.user.name, inbox.user.id);
  const typing = conversation && inbox.activity?.roomId === conversation.room.id ? memberName(conversation.room, inbox.activity.account) : null;

  return (
    <main className={'workspace' + (opened ? ' conversation-open' : '')}>
      <aside className="rail" aria-label="Relay Chat account">
        <div className="brand-mark" aria-label="Relay Chat">
          <MessageCircle size={23} strokeWidth={2.4} />
        </div>
        <div className="rail-bottom">
          <button className="account-button" aria-label="Account" title="Account" onClick={() => setPanel('account')}>
            <Avatar person={profile} size={36} />
          </button>
        </div>
      </aside>

      <section className="inbox" aria-label="Chats">
        <div className="inbox-top">
          <div className="brand">
            <span className="brand-mark">
              <MessageCircle size={19} strokeWidth={2.4} />
            </span>
            <span>Relay Chat</span>
          </div>
          <button className="mobile-account account-button" aria-label="Account" onClick={() => setPanel('account')}>
            <Avatar person={profile} size={29} />
            <ChevronDown size={14} />
          </button>
        </div>
        <div className="inbox-heading">
          <div>
            <h1>Chats</h1>
            <p className="status" data-connection={inbox.connection}>
              {connectionLabel[inbox.connection]}
            </p>
          </div>
          <button className="primary icon-button" aria-label="New message" title="New message" onClick={() => setPanel('new')}>
            <Plus size={22} />
          </button>
        </div>
        <label className="search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search chats"
            placeholder="Search chats"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <div className="filters">
          {chatFilters.map((option) => (
            <button key={option.id} aria-pressed={filter === option.id} onClick={() => setFilter(option.id)}>
              {option.label}
            </button>
          ))}
        </div>
        <div className="thread-list">
          {list.map((thread) => (
            <button
              className="thread"
              key={thread.room.id}
              aria-current={conversation?.room.id === thread.room.id ? 'true' : undefined}
              onClick={() => open(thread)}
            >
              <Avatar person={thread.display} />
              <span className="thread-copy">
                <strong>{thread.display.name}</strong>
                <span>{threadPreview(thread, inbox.account)}</span>
              </span>
              <span className="thread-meta">
                {thread.last && <time dateTime={new Date(thread.last.sentAt).toISOString()}>{threadTime(thread.last.sentAt)}</time>}
                {!!thread.unread && (
                  <span className="unread" aria-label={thread.unread + ' unread'}>
                    {thread.unread}
                  </span>
                )}
              </span>
            </button>
          ))}
          {!list.length && (
            <p className="empty">
              {inbox.ready ? (inbox.threads.length ? 'No matching chats.' : 'Start a chat with a username.') : 'Loading chats…'}
            </p>
          )}
        </div>
      </section>

      {conversation && (
        <section className="conversation" aria-label={'Conversation with ' + conversation.display.name}>
          <header className="conversation-header">
            <button className="back icon-button" aria-label="Back to chats" onClick={() => setOpened(false)}>
              <ArrowLeft size={22} />
            </button>
            <Avatar person={conversation.display} size={42} />
            <div>
              <h2>{conversation.display.name}</h2>
              <p>{typing ? typing + ' is typing…' : conversation.room.name ? conversation.room.members.length + ' members' : 'Direct message'}</p>
            </div>
          </header>
          <div className="transcript" ref={transcript} role="log" aria-label="Messages">
            <div className="messages">
              {inbox.messages.map((message, index) => {
                const previous = inbox.messages[index - 1];
                const own = message.sender === inbox.account;
                const newDay = startsDay(message.sentAt, previous?.sentAt);
                return (
                  <div className="message-row" key={message.id}>
                    {newDay && (
                      <div className="date">
                        <span>{dayLabel(message.sentAt)}</span>
                      </div>
                    )}
                    <div className={'bubble' + (own ? ' own' : '')}>
                      {!own && conversation.room.name && <strong className="sender">{memberName(conversation.room, message.sender)}</strong>}
                      <p>{message.body}</p>
                      <span className="bubble-meta">
                        <time dateTime={new Date(message.sentAt).toISOString()}>{clockTime(message.sentAt)}</time>
                        {own &&
                          (message.failed ? (
                            <span>Failed</span>
                          ) : message.pending ? (
                            <Clock3 size={14} aria-label="Queued" />
                          ) : (
                            <CheckCheck size={16} aria-label="Sent" />
                          ))}
                      </span>
                    </div>
                  </div>
                );
              })}
              {inbox.ready && !inbox.messages.length && <p className="empty">Start the conversation with a message.</p>}
            </div>
          </div>
          <form className="composer" onSubmit={(event) => void send(event)}>
            {inbox.problem && (
              <p className="problem" role="alert">
                {inbox.problem}
              </p>
            )}
            <textarea
              rows={1}
              aria-label="Message"
              placeholder="Write a message"
              maxLength={2000}
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                if (event.target.value) inbox.typing();
              }}
              onKeyDown={enter}
            />
            <button className="primary icon-button" type="submit" aria-label="Send message" disabled={!inbox.ready || !draft.trim() || sending}>
              <Send size={18} />
            </button>
          </form>
        </section>
      )}

      <dialog ref={dialog} aria-labelledby="panel-title" onClose={() => setPanel(null)}>
        <header className="panel-header">
          <h2 id="panel-title">{panel === 'account' ? 'Your account' : 'New message'}</h2>
          <button aria-label="Close" className="icon-button" onClick={() => setPanel(null)}>
            <X size={21} />
          </button>
        </header>
        {panel === 'account' ? (
          <div className="panel-form">
            <div className="choice">
              <Avatar person={profile} size={37} />
              <span>{profile.name}</span>
              <small>@{inbox.account}</small>
            </div>
            <button
              className="action subtle-action"
              onClick={() => {
                setPanel(null);
                setOpened(false);
                setDraft('');
                inbox.signOut();
              }}
            >
              Sign out
            </button>
          </div>
        ) : (
          <form className="panel-form" onSubmit={(event) => void createChat(event)}>
            <label>
              Usernames
              <input
                required
                maxLength={500}
                placeholder="e.g. maya or maya, jordan"
                value={usernames}
                onChange={(event) => setUsernames(event.target.value)}
              />
            </label>
            <label>
              Group name <span className="optional">(optional for direct chats)</span>
              <input maxLength={60} value={groupName} onChange={(event) => setGroupName(event.target.value)} />
            </label>
            {inbox.problem && (
              <p className="problem" role="alert">
                {inbox.problem}
              </p>
            )}
            <button type="submit" className="primary action" disabled={creating || !usernames.trim()}>
              Start chat
            </button>
          </form>
        )}
      </dialog>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
