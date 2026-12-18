import { useEffect, useState, type ComponentProps as ReactComponentProps, type ReactNode } from 'react';
import {
  NImage,
  NInput,
  NPage,
  NPress,
  NScrollView,
  NText,
  NTextarea,
  NView,
  useNSafeAreaFrame,
  useNSafeAreaInsets,
  type ComponentProps
} from 'nayan-ui/components';
import { ApertureIcon } from 'nayan-ui/icons/components/aperture';
import { ArrowLeftIcon } from 'nayan-ui/icons/components/arrow-left';
import { ArrowUpRightIcon } from 'nayan-ui/icons/components/arrow-up-right';
import { BellIcon } from 'nayan-ui/icons/components/bell';
import { CheckIcon } from 'nayan-ui/icons/components/check';
import { CheckCheckIcon } from 'nayan-ui/icons/components/check-check';
import { ChevronRightIcon } from 'nayan-ui/icons/components/chevron-right';
import { CircleUserRoundIcon } from 'nayan-ui/icons/components/circle-user-round';
import { HeartIcon } from 'nayan-ui/icons/components/heart';
import { HouseIcon } from 'nayan-ui/icons/components/house';
import { ImageIcon } from 'nayan-ui/icons/components/image';
import { MessageCircleIcon } from 'nayan-ui/icons/components/message-circle';
import { PencilIcon } from 'nayan-ui/icons/components/pencil';
import { PlusIcon } from 'nayan-ui/icons/components/plus';
import { ReplyIcon } from 'nayan-ui/icons/components/reply';
import { SendIcon } from 'nayan-ui/icons/components/send';
import { Trash2Icon } from 'nayan-ui/icons/components/trash-2';
import { UsersIcon } from 'nayan-ui/icons/components/users';
import { XIcon } from 'nayan-ui/icons/components/x';
import type { PickedImage } from 'nayan-ui/image-picker';
import { useIdentityForm } from './forms';
import { useDirectory, useInbox } from './inbox';
import { avatar, memberName, type Account, type ChatMessage } from './models';
import { filterThreads, threadPreview } from './presentation';
import { palette } from './theme';
import { clockTime, threadTime } from './time';

const styles = {
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  card: { backgroundColor: palette.card, borderColor: palette.line, borderWidth: 1, borderStyle: 'solid', borderRadius: 20, minWidth: 0 },
  box: { padding: 18, gap: 14 },
  fill: { flex: 1, minHeight: 0, minWidth: 0 },
  pane: { width: '100%', alignSelf: 'center', gap: 24 },
  divider: { borderWidth: 0, borderTopWidth: 1, borderColor: palette.line, borderStyle: 'solid' }
} as const;

const tabs = [
  ['Home', HouseIcon],
  ['Community', UsersIcon],
  ['Chats', MessageCircleIcon],
  ['Notifications', BellIcon],
  ['Account', CircleUserRoundIcon]
] as const;
type Tab = (typeof tabs)[number][0];
type Screen = 'compose' | 'new-chat' | 'new-community' | 'comments' | 'edit-profile' | 'delete-message';
interface Post {
  id: string;
  body: string;
  image: string | null;
  authorName: string;
  authorId: string;
  communityId: string | null;
  communityName: string | null;
  createdAt: number;
  likes: number;
  liked: boolean;
  comments: number;
}
interface Community {
  id: string;
  name: string;
  description: string;
  image: string | null;
  members: number;
  joined: boolean;
}
interface Activity {
  id: string;
  kind: 'chat' | 'like' | 'comment';
  target: string;
  detail: string;
  seen: boolean;
  actorName: string;
  actorId: string;
  createdAt: number;
}
type Comment = Pick<Post, 'id' | 'body' | 'authorName' | 'authorId' | 'createdAt'>;

function Label({
  children,
  size = 14,
  color = palette.text,
  bold = false,
  lines,
  width,
  tracking = 0
}: {
  children: ReactNode;
  size?: number;
  color?: string;
  bold?: boolean;
  lines?: number;
  width?: number;
  tracking?: number;
}) {
  return (
    <NText
      width={width}
      numberOfLines={lines}
      style={{ maxWidth: '100%', flexShrink: 1, fontSize: size, letterSpacing: tracking, color, fontWeight: bold ? '700' : '400' }}
    >
      {children}
    </NText>
  );
}

function Brand() {
  return (
    <NView style={{ ...styles.row, gap: 10 }}>
      <NView style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: palette.accent, alignItems: 'center', justifyContent: 'center' }}>
        <ApertureIcon color="#FFF" size={24} />
      </NView>
      <Label size={25} tracking={-0.9} bold>
        Gather
      </Label>
    </NView>
  );
}

function SectionTitle({ title, detail, wide }: { title: string; detail?: string; wide: boolean }) {
  return (
    <NView style={{ gap: 5, paddingVertical: wide ? 8 : 3 }}>
      <Label size={wide ? 43 : 32} tracking={wide ? -1.6 : -0.85} bold>
        {title}
      </Label>
      {detail && (
        <Label color={palette.muted} size={15}>
          {detail}
        </Label>
      )}
    </NView>
  );
}

function Button({
  label,
  onPress,
  icon,
  width,
  testID,
  primary = false,
  disabled = false,
  quiet = false
}: {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
  width?: number;
  testID?: string;
  primary?: boolean;
  disabled?: boolean;
  quiet?: boolean;
}) {
  return (
    <NPress
      accessibilityLabel={label}
      accessibilityRole="button"
      testID={testID}
      width={width}
      onPress={onPress}
      disabled={disabled}
      style={{
        ...styles.row,
        justifyContent: 'center',
        gap: 7,
        height: 44,
        paddingHorizontal: quiet ? 9 : 16,
        borderRadius: 11,
        opacity: disabled ? 0.48 : 1,
        backgroundColor: primary ? palette.accent : quiet ? 'transparent' : palette.tint
      }}
    >
      {icon}
      <Label color={primary ? '#FFF' : palette.accent} bold size={13}>
        {label}
      </Label>
    </NPress>
  );
}

function IconButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <NPress
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: palette.tint, alignItems: 'center', justifyContent: 'center' }}
    >
      {children}
    </NPress>
  );
}

function Avatar({ name, id, size = 42, online }: { name: string; id: string; size?: number; online?: boolean }) {
  const item = avatar(name, id);
  return (
    <NView
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: item.color,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative'
      }}
    >
      <Label size={Math.round(size * 0.31)} color={item.ink} bold>
        {item.initials}
      </Label>
      {online && (
        <NView
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: 12,
            height: 12,
            borderRadius: 6,
            borderColor: palette.card,
            borderWidth: 2,
            borderStyle: 'solid',
            backgroundColor: palette.success
          }}
        />
      )}
    </NView>
  );
}

function Panel({ children, style, width }: { children: ReactNode; style?: ComponentProps['style']; width?: number }) {
  return (
    <NView width={width} style={[styles.card, styles.box, { maxWidth: '100%' }, style]}>
      {children}
    </NView>
  );
}

function Field({
  label,
  native,
  multiline,
  ...props
}: ReactComponentProps<typeof NTextarea> & { label: string; native: boolean; multiline?: boolean }) {
  const Control = multiline ? NTextarea : NInput;
  if (native) return <Control {...props} label={label} />;
  return (
    <NView style={{ gap: 7 }}>
      <Label size={13} bold>
        {label}
      </Label>
      <Control {...props} accessibilityLabel={label} />
    </NView>
  );
}

function Scroll({ children, gutter, native = false, screenKey }: { children: ReactNode; gutter: number; native?: boolean; screenKey: string }) {
  const spacing = { paddingTop: 18, paddingBottom: 24, paddingHorizontal: gutter };
  if (native) {
    return (
      <NPage key={screenKey} safeArea={false} viewportStyle={{ flex: 1, minHeight: 0 }} style={{ flex: 1, minHeight: 0 }}>
        <NScrollView style={styles.fill} contentContainerStyle={spacing}>
          {children}
        </NScrollView>
      </NPage>
    );
  }
  return (
    <NScrollView key={screenKey} style={[styles.fill, { overflowY: 'auto', overflowX: 'hidden' }]} contentContainerStyle={spacing}>
      {children}
    </NScrollView>
  );
}

function when(time: number) {
  const minutes = Math.max(0, Math.floor((Date.now() - Number(time)) / 60_000));
  return minutes < 1 ? 'Just now' : minutes < 60 ? minutes + 'm' : minutes < 1440 ? Math.floor(minutes / 60) + 'h' : threadTime(Number(time));
}

export function Gather({ endpoint, native = false, viewportWidth }: { endpoint: string; native?: boolean; viewportWidth?: number }) {
  const [tab, setTab] = useState<Tab>('Home');
  const [screen, setScreen] = useState<Screen>();
  const [selectedRoom, selectRoom] = useState('');
  const inbox = useInbox(endpoint, tab === 'Chats' && !!selectedRoom, native);
  const form = useIdentityForm(inbox.authenticate);
  const directory = useDirectory(screen === 'new-chat', inbox.connection, inbox.findPeople);
  const insets = useNSafeAreaInsets();
  const frame = useNSafeAreaFrame();
  const width = (viewportWidth || frame.width || 360) - insets.left - insets.right;
  const wide = width >= 1024;
  const compact = width < 380;
  const gutter = wide ? 32 : compact ? 12 : 16;
  const splitFeed = wide && tab === 'Home' && !screen;
  const railWidth = 296;
  const contentWidth = Math.max(0, Math.min(splitFeed ? 1072 : 720, width - 2 * gutter));
  const feedWidth = contentWidth - (splitFeed ? railWidth + styles.pane.gap : 0);
  const photoWidth = feedWidth - (compact ? 26 : 34);
  const feedImageHeight = Math.max(140, Math.min(396, Math.round(photoWidth * 0.61)));
  const authWidth = Math.min(contentWidth, 460);
  const authFieldWidth = native ? Math.max(0, authWidth - 42) : undefined;
  const splitAuth = wide && !native;
  const authPageWidth = splitAuth ? Math.min(1016, width - 2 * gutter) : authWidth;
  const panelFieldWidth = native ? Math.max(0, contentWidth - 38) : undefined;
  const tabWidth = Math.min(width, 630);
  const composerWidth = Math.min(width, 720);
  const insetContent = native ? Math.max(0, (width - 2 * gutter - contentWidth) / 2) : undefined;
  const communityCardWidth = contentWidth >= 650 ? Math.floor((contentWidth - 14) / 2) : contentWidth;
  const safeHorizontal = { paddingLeft: insets.left, paddingRight: insets.right };
  const [posts, setPosts] = useState<Post[]>([]);
  const [more, setMore] = useState(false);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [community, setCommunity] = useState<Community>();
  const screenKey = screen ?? (tab === 'Chats' && selectedRoom ? selectedRoom : community ? community.id : tab);
  const [search, setSearch] = useState('');
  const [postTarget, setPostTarget] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [draft, setDraft] = useState('');
  const [second, setSecond] = useState('');
  const [photo, setPhoto] = useState<PickedImage>();
  const [reply, setReply] = useState<ChatMessage>();
  const [edit, setEdit] = useState<ChatMessage>();
  const [actions, setActions] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);

  const connected = inbox.connection === 'online';
  const signedIn = Boolean(inbox.user);
  const { socialRequest } = inbox;
  const unread = activity.filter((item) => !item.seen).length;
  const unreadChats = inbox.threads.reduce((sum, thread) => sum + thread.unread, 0);
  const imageUrl = (file: string) => endpoint + '/images/' + encodeURIComponent(file);

  useEffect(() => {
    if (!connected) return;
    let active = true;
    socialRequest<Community[]>('social:communities')
      .then((data) => {
        if (active) setCommunities(data);
      })
      .catch(() => {});
    socialRequest<Activity[]>('social:activity')
      .then((data) => {
        if (active) setActivity(data);
      })
      .catch(() => {});
    if (screen === 'comments' && postTarget)
      socialRequest<Comment[]>('social:comments', { id: postTarget })
        .then((result) => {
          if (active) setComments(result);
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [connected, inbox.socialRevision, postTarget, screen, socialRequest]);

  const feedScope = tab === 'Community' ? community?.id : undefined;
  const myPosts = tab === 'Account';
  useEffect(() => {
    if (!connected || (tab === 'Community' && !feedScope) || tab === 'Chats' || tab === 'Notifications') return;
    let active = true;
    setLoading(true);
    socialRequest<{ posts: Post[]; hasMore: boolean }>('social:feed', { community: feedScope, mine: myPosts })
      .then((data) => {
        if (!active) return;
        setPosts(data.posts);
        setMore(data.hasMore);
      })
      .catch((error) => {
        if (active) setProblem(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [connected, feedScope, inbox.socialRevision, myPosts, socialRequest, tab]);

  useEffect(() => {
    if (connected && tab === 'Notifications') void socialRequest('social:change', { action: 'seen' }).catch(() => {});
  }, [connected, socialRequest, tab]);

  useEffect(() => {
    if (signedIn) return;
    setPosts([]);
    setActivity([]);
    setCommunity(undefined);
    setCommunities([]);
    setScreen(undefined);
    setTab('Home');
    selectRoom('');
  }, [signedIn]);

  useEffect(
    () => () => {
      if (photo) void import('nayan-ui/image-picker').then(({ imagePicker }) => imagePicker.release(photo.uri)).catch(() => {});
    },
    [photo]
  );

  function clearComposer() {
    setDraft('');
    setSecond('');
    setPhoto(undefined);
    setProblem('');
    setActions('');
    setReply(undefined);
    setEdit(undefined);
  }

  function changeTab(next: Tab) {
    if (next !== tab) setPosts([]);
    setTab(next);
    setScreen(undefined);
    setCommunity(undefined);
    selectRoom('');
    clearComposer();
  }

  function openScreen(next: Screen) {
    clearComposer();
    if (next === 'new-chat') directory.reset();
    if (next === 'edit-profile' && inbox.user) {
      setDraft(inbox.user.name);
      setSecond(inbox.user.bio);
    }
    setScreen(next);
  }

  async function act<T>(operation: () => Promise<T>, done?: (value: T) => void) {
    if (busy) return;
    setBusy(true);
    setProblem('');
    try {
      const value = await operation();
      done?.(value);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'The request failed.');
    } finally {
      setBusy(false);
    }
  }

  const change = <T,>(action: string, data?: unknown) => socialRequest<T>('social:change', { action, data });

  function post() {
    void act(
      async () => {
        const image = photo?.base64 ? await inbox.upload(photo.base64) : null;
        const id = 'post-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
        return change('post', { id, body: draft, image, community: tab === 'Community' ? community?.id : undefined });
      },
      () => {
        setScreen(undefined);
        clearComposer();
      }
    );
  }

  function pickPhoto() {
    void act(async () => {
      const { imagePicker } = await import('nayan-ui/image-picker');
      const result = await imagePicker.pickFromLibrary({ format: 'jpeg', quality: 0.82, maxDimension: 1440, base64: true });
      if (!result.canceled) {
        const chosen = result.assets[0];
        if (!chosen?.base64) throw new Error('This photo could not be selected.');
        if (chosen.base64.length > 5_600_000) {
          void imagePicker.release(chosen.uri).catch(() => {});
          throw new Error('Choose an image under 4 MB.');
        }
        setPhoto(chosen);
      }
    });
  }

  function openChat(id: string) {
    setTab('Chats');
    setScreen(undefined);
    clearComposer();
    selectRoom(id);
    inbox.selectRoom(id);
  }

  function sendChat() {
    if (!draft.trim()) return;
    void act(
      () => (edit ? inbox.editMessage(edit.id, draft) : inbox.send(draft, reply?.id)),
      (ok) => {
        if (ok) clearComposer();
      }
    );
  }

  function openComments(id: string) {
    setPostTarget(id);
    setComments([]);
    openScreen('comments');
  }

  const self = inbox.user;
  const error = problem || inbox.problem;
  if (!self)
    return (
      <NView style={{ ...styles.fill, ...safeHorizontal, backgroundColor: palette.bg, paddingTop: insets.top, overflow: 'hidden' }}>
        <Scroll gutter={gutter} native={native} screenKey="sign-in">
          <NView
            width={authPageWidth}
            style={{
              width: authPageWidth,
              alignSelf: native ? 'flex-start' : 'center',
              marginLeft: native ? Math.max(0, (width - 2 * gutter - authWidth) / 2) : undefined,
              paddingTop: native ? 16 : splitAuth ? 65 : 38,
              flexDirection: splitAuth ? 'row' : 'column',
              gap: splitAuth ? 22 : 14
            }}
          >
            {splitAuth && (
              <NView style={{ ...styles.fill, position: 'relative', borderRadius: 24, overflow: 'hidden', backgroundColor: palette.tint }}>
                <NImage
                  source={{ uri: imageUrl('pink-facade.jpg') }}
                  contentFit="cover"
                  style={{ position: 'absolute', top: 0, bottom: 0, width: '100%', height: '100%' }}
                />
              </NView>
            )}
            {inbox.booting ? (
              <Panel width={authWidth}>
                <Brand />
                <Label color={palette.muted}>Opening Gather…</Label>
              </Panel>
            ) : (
              <Panel width={authWidth} style={{ padding: splitAuth ? 36 : 20, gap: 17 }}>
                <Brand />
                <SectionTitle title={form.register ? 'Create account' : 'Sign in'} wide={splitAuth} />
                {form.register && (
                  <Field
                    native={native}
                    width={authFieldWidth}
                    label="Display name"
                    value={form.credentials.name}
                    onChangeText={(value) => form.change('name', value)}
                    maxLength={60}
                  />
                )}
                <Field
                  native={native}
                  label="Username"
                  width={authFieldWidth}
                  value={form.credentials.username}
                  onChangeText={(value) => form.change('username', value)}
                  autoCapitalize="none"
                  autoComplete="username"
                />
                <Field
                  native={native}
                  label="Password"
                  width={authFieldWidth}
                  value={form.credentials.password}
                  onChangeText={(value) => form.change('password', value)}
                  secureTextEntry
                  type="password"
                  autoComplete={form.register ? 'new-password' : 'current-password'}
                />
                {error && (
                  <Label width={authFieldWidth} color={palette.danger}>
                    {error}
                  </Label>
                )}
                <Button
                  primary
                  width={authFieldWidth}
                  testID="identity-submit"
                  label={form.register ? 'Create account' : 'Sign in'}
                  disabled={form.busy}
                  onPress={() => void form.submit()}
                />
                <Button quiet width={authFieldWidth} label={form.register ? 'Back to sign in' : 'Create an account'} onPress={form.toggle} />
              </Panel>
            )}
          </NView>
        </Scroll>
      </NView>
    );

  const feed = (
    <NView style={{ flex: 1, minWidth: 0, gap: 15 }}>
      {!loading && !posts.length && (
        <Panel>
          <Label bold>No posts yet</Label>
          <Label color={palette.muted}>Share an update to start the conversation.</Label>
        </Panel>
      )}
      {posts.map((item) => (
        <NView
          key={item.id}
          width={native ? feedWidth : undefined}
          style={[styles.card, { overflow: 'hidden', gap: 13, paddingTop: 15, paddingBottom: 7 }]}
        >
          <NView style={{ ...styles.row, paddingHorizontal: compact ? 12 : 16, gap: 11 }}>
            <Avatar name={item.authorName} id={item.authorId} size={44} />
            <NView style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Label size={15} bold lines={1}>
                {item.authorName}
              </Label>
              <Label size={12} color={palette.muted} lines={1}>
                {item.communityName ?? when(item.createdAt)}
              </Label>
            </NView>
            {item.communityName && (
              <Label color={palette.muted} size={12}>
                {when(item.createdAt)}
              </Label>
            )}
          </NView>
          {!!item.body && (
            <NView style={{ paddingHorizontal: compact ? 12 : 16 }}>
              <Label size={wide ? 16 : 15}>{item.body}</Label>
            </NView>
          )}
          {item.image && (
            <NView style={{ marginHorizontal: compact ? 12 : 16, overflow: 'hidden', borderRadius: 14, backgroundColor: palette.bg }}>
              <NImage
                source={{ uri: imageUrl(item.image) }}
                contentFit="cover"
                style={{ width: native ? photoWidth : '100%', height: feedImageHeight }}
              />
            </NView>
          )}
          <NView style={{ ...styles.row, ...styles.divider, marginHorizontal: compact ? 12 : 16, gap: 8 }}>
            <Button
              label={item.likes + (item.likes === 1 ? ' like' : ' likes')}
              quiet
              icon={<HeartIcon size={17} color={item.liked ? palette.danger : palette.accent} />}
              onPress={() => void act(() => change('like', { id: item.id, like: !item.liked }))}
            />
            <Button
              label={item.comments + (item.comments === 1 ? ' comment' : ' comments')}
              quiet
              icon={<MessageCircleIcon size={17} color={palette.accent} />}
              onPress={() => openComments(item.id)}
            />
          </NView>
        </NView>
      ))}
      {more && (
        <Button
          label="Load more posts"
          onPress={() =>
            void act(
              () =>
                socialRequest<{ posts: Post[]; hasMore: boolean }>('social:feed', {
                  community: feedScope,
                  mine: myPosts,
                  before: Number(posts.at(-1)?.createdAt)
                }),
              (page) => {
                setPosts((current) => [...current, ...page.posts]);
                setMore(page.hasMore);
              }
            )
          }
        />
      )}
    </NView>
  );

  const directoryContent = (
    <Panel>
      <Label size={21} bold>
        Choose people
      </Label>
      <NInput width={panelFieldWidth} placeholder="Search by name or username" value={directory.query} onChangeText={directory.setQuery} />
      {directory.selected.length > 0 && (
        <Label color={palette.accent} bold>
          {directory.selected.map((person) => person.name).join(', ')}
        </Label>
      )}
      {directory.error && <Label color={palette.danger}>{directory.error}</Label>}
      {!directory.loading && !directory.people.length && <Label color={palette.muted}>No people found</Label>}
      {directory.people.map((person) => (
        <Person
          key={person.id}
          person={person}
          selected={directory.selected.some((item) => item.id === person.id)}
          onPress={() => directory.toggle(person)}
        />
      ))}
      {directory.selected.length > 1 && (
        <Field
          native={native}
          width={panelFieldWidth}
          label="Group name"
          value={directory.groupName}
          onChangeText={directory.setGroupName}
          maxLength={60}
        />
      )}
      <Button
        label="Start chat"
        primary
        disabled={!connected || !directory.selected.length || busy || (directory.selected.length > 1 && !directory.groupName.trim())}
        onPress={() =>
          void act(
            () =>
              inbox.createConversation(
                directory.selected.map((person) => person.id),
                directory.groupName
              ),
            (ok) => {
              if (ok) {
                selectRoom('new');
                setScreen(undefined);
                clearComposer();
              }
            }
          )
        }
      />
    </Panel>
  );

  const conversation = inbox.conversation;
  const chatRoom = Boolean(selectedRoom && conversation && tab === 'Chats' && !screen);
  const typing =
    chatRoom && conversation && inbox.activity?.roomId === conversation.room.id
      ? memberName(conversation.room, inbox.activity.account) + ' is typing…'
      : '';
  const peer = conversation?.room.members.find((member) => member.id !== self.id);
  const threads = filterThreads(inbox.threads, search, 'all');

  const header = (
    <NView
      style={{
        ...styles.between,
        width: '100%',
        maxWidth: 1136,
        alignSelf: 'center',
        paddingHorizontal: gutter,
        height: wide ? 73 : 60,
        gap: 12
      }}
    >
      {screen || chatRoom || (tab === 'Community' && community) ? (
        <>
          <IconButton
            label="Back"
            onPress={() => {
              if (screen) setScreen(undefined);
              else if (chatRoom) selectRoom('');
              else setCommunity(undefined);
              clearComposer();
            }}
          >
            <ArrowLeftIcon size={21} color={palette.accent} />
          </IconButton>
          <NView style={{ flex: 1, minWidth: 0, gap: 1 }}>
            <Label size={19} bold lines={1}>
              {screen
                ? {
                    compose: 'New post',
                    'new-chat': 'New chat',
                    'new-community': 'Create community',
                    comments: 'Comments',
                    'edit-profile': 'Edit profile',
                    'delete-message': 'Delete message'
                  }[screen]
                : chatRoom
                  ? conversation?.display.name
                  : community?.name}
            </Label>
            {chatRoom && (
              <Label color={palette.muted} size={12}>
                {typing || (conversation?.room.name ? conversation.room.members.length + ' members' : peer?.online ? 'Online' : 'Direct message')}
              </Label>
            )}
          </NView>
        </>
      ) : (
        <>
          <NPress accessibilityLabel="Gather home" onPress={() => changeTab('Home')} style={{ ...styles.row, height: 44 }}>
            <Brand />
          </NPress>
          {tab === 'Home' && <Button label="New post" primary onPress={() => openScreen('compose')} icon={<PlusIcon size={18} color="#FFF" />} />}
          {tab === 'Chats' && <Button label="New chat" primary onPress={() => openScreen('new-chat')} icon={<PlusIcon size={18} color="#FFF" />} />}
          {tab === 'Community' && (
            <Button label="Create" onPress={() => openScreen('new-community')} icon={<PlusIcon size={18} color={palette.accent} />} />
          )}
        </>
      )}
    </NView>
  );

  let body: ReactNode;
  if (screen === 'new-chat') body = directoryContent;
  else if (screen === 'compose')
    body = (
      <Panel>
        <NView style={{ ...styles.row, gap: 10 }}>
          <Avatar name={self.name} id={self.id} />
          <NView>
            <Label bold>{self.name}</Label>
            <Label color={palette.muted}>{community ? community.name : 'Public timeline'}</Label>
          </NView>
        </NView>
        <NTextarea width={panelFieldWidth} placeholder="What’s new?" value={draft} onChangeText={setDraft} maxLength={1200} numberOfLines={5} />
        {photo && (
          <NView style={{ gap: 7 }}>
            <NImage source={{ uri: photo.uri }} contentFit="cover" style={{ width: '100%', height: 200, borderRadius: 13 }} />
            <Button quiet label="Remove photo" onPress={() => setPhoto(undefined)} />
          </NView>
        )}
        <NView style={{ ...styles.between, gap: 7, flexWrap: 'wrap' }}>
          <Button label="Add photo" icon={<ImageIcon size={17} color={palette.accent} />} disabled={busy} onPress={pickPhoto} />
          <Button label="Publish" primary disabled={!connected || busy || (!draft.trim() && !photo)} onPress={post} />
        </NView>
      </Panel>
    );
  else if (screen === 'edit-profile')
    body = (
      <Panel>
        <Field native={native} width={panelFieldWidth} label="Display name" value={draft} onChangeText={setDraft} maxLength={60} />
        <Field
          native={native}
          multiline
          width={panelFieldWidth}
          label="Bio"
          value={second}
          onChangeText={setSecond}
          maxLength={160}
          numberOfLines={3}
        />
        <Button
          label="Save profile"
          primary
          disabled={!connected || busy || !draft.trim()}
          onPress={() =>
            void act(
              () => inbox.updateProfile(draft, second),
              (ok) => {
                if (ok) {
                  setScreen(undefined);
                  clearComposer();
                }
              }
            )
          }
        />
      </Panel>
    );
  else if (screen === 'new-community')
    body = (
      <Panel>
        <Field native={native} width={panelFieldWidth} label="Community name" value={draft} onChangeText={setDraft} maxLength={50} />
        <Field native={native} multiline width={panelFieldWidth} label="Description" value={second} onChangeText={setSecond} maxLength={220} />
        <Button
          label="Create community"
          primary
          disabled={!draft.trim() || !second.trim() || !connected || busy}
          onPress={() =>
            void act(
              () => change('create-community', { name: draft, description: second }),
              () => {
                setScreen(undefined);
                clearComposer();
              }
            )
          }
        />
      </Panel>
    );
  else if (screen === 'comments')
    body = (
      <Panel>
        {!comments.length && <Label color={palette.muted}>No comments yet</Label>}
        {comments.map((comment) => (
          <NView key={comment.id} style={{ ...styles.row, gap: 10, alignItems: 'flex-start' }}>
            <Avatar name={comment.authorName} id={comment.authorId} size={34} />
            <NView style={{ ...styles.fill, gap: 3 }}>
              <Label bold>{comment.authorName}</Label>
              <Label>{comment.body}</Label>
            </NView>
            <Label color={palette.muted} size={12}>
              {when(comment.createdAt)}
            </Label>
          </NView>
        ))}
        <NTextarea width={panelFieldWidth} placeholder="Add a comment" value={draft} onChangeText={setDraft} maxLength={800} numberOfLines={2} />
        <Button
          label="Send comment"
          primary
          disabled={!connected || busy || !draft.trim()}
          onPress={() =>
            void act(
              () => change('comment', { id: postTarget, body: draft }),
              () => setDraft('')
            )
          }
        />
      </Panel>
    );
  else if (screen === 'delete-message')
    body = (
      <Panel>
        <Label bold size={18}>
          Remove this message for everyone in the chat?
        </Label>
        <Button
          label="Delete message"
          primary
          disabled={!connected || busy}
          onPress={() =>
            edit &&
            void act(
              () => inbox.deleteMessage(edit.id),
              (ok) => {
                if (ok) {
                  setScreen(undefined);
                  clearComposer();
                }
              }
            )
          }
        />
        <Button
          label="Cancel"
          quiet
          onPress={() => {
            setScreen(undefined);
            clearComposer();
          }}
        />
      </Panel>
    );
  else if (chatRoom && conversation)
    body = (
      <NView style={{ gap: 10 }}>
        {inbox.hasMore && <Button label="Load earlier messages" disabled={inbox.historyBusy} onPress={() => void inbox.older()} />}
        {!inbox.messages.length && (
          <Panel>
            <Label color={palette.muted}>{inbox.historyBusy ? 'Loading messages…' : 'Say hello to start the chat.'}</Label>
          </Panel>
        )}
        {inbox.messages.map((message) => {
          const own = message.sender === self.id;
          const read = conversation.room.members.filter((member) => member.id !== self.id).every((member) => member.readSequence >= message.sequence);
          return (
            <NView key={message.id} style={{ alignSelf: own ? 'flex-end' : 'flex-start', maxWidth: '87%', gap: 5 }}>
              <NPress
                accessibilityLabel={message.deleted ? 'Message deleted' : 'Message from ' + memberName(conversation.room, message.sender)}
                onPress={() => setActions(actions === message.id ? '' : message.id)}
                disabled={message.deleted}
                style={{
                  padding: 12,
                  borderRadius: 17,
                  borderBottomLeftRadius: own ? 17 : 5,
                  borderBottomRightRadius: own ? 5 : 17,
                  backgroundColor: own ? palette.tint : palette.card,
                  gap: 5
                }}
              >
                {!own && !!conversation.room.name && (
                  <Label color={palette.accent} size={12} bold>
                    {memberName(conversation.room, message.sender)}
                  </Label>
                )}
                {message.reply && (
                  <NView style={{ borderLeftColor: palette.accent, borderLeftWidth: 3, paddingLeft: 8 }}>
                    <Label color={palette.muted} size={12} lines={2}>
                      {message.reply.body}
                    </Label>
                  </NView>
                )}
                <Label color={message.deleted ? palette.muted : palette.text}>{message.body}</Label>
                <NView style={{ ...styles.row, alignSelf: 'flex-end', gap: 5 }}>
                  <Label color={palette.muted} size={11}>
                    {message.editedAt ? 'Edited · ' : ''}
                    {clockTime(message.sentAt)}
                  </Label>
                  {!!own && (read ? <CheckCheckIcon size={15} color={palette.accent} /> : <CheckIcon size={15} color={palette.muted} />)}
                </NView>
              </NPress>
              {actions === message.id && (
                <NView style={{ ...styles.row, flexWrap: 'wrap', gap: 4 }}>
                  <Button
                    label="Reply"
                    quiet
                    icon={<ReplyIcon size={14} color={palette.accent} />}
                    onPress={() => {
                      clearComposer();
                      setReply(message);
                    }}
                  />
                  {own && (
                    <Button
                      label="Edit"
                      quiet
                      icon={<PencilIcon size={14} color={palette.accent} />}
                      onPress={() => {
                        clearComposer();
                        setEdit(message);
                        setDraft(message.body);
                      }}
                    />
                  )}
                  {own && (
                    <Button
                      label="Delete"
                      quiet
                      icon={<Trash2Icon size={14} color={palette.accent} />}
                      onPress={() => {
                        openScreen('delete-message');
                        setEdit(message);
                      }}
                    />
                  )}
                </NView>
              )}
            </NView>
          );
        })}
      </NView>
    );
  else if (tab === 'Chats')
    body = (
      <NView style={{ gap: 15 }}>
        <SectionTitle title="Chats" wide={wide} />
        <NInput width={native ? contentWidth : undefined} placeholder="Search chats" value={search} onChangeText={setSearch} />
        <NView style={[styles.card, { overflow: 'hidden' }]}>
          {threads.map((thread, index) => (
            <NPress
              key={thread.room.id}
              accessibilityLabel={thread.display.name}
              onPress={() => openChat(thread.room.id)}
              style={[{ ...styles.row, padding: 14, gap: 12 }, index > 0 && styles.divider]}
            >
              <Avatar name={thread.display.name} id={thread.room.id} size={46} />
              <NView style={{ ...styles.fill, gap: 4 }}>
                <Label size={15} lines={1} bold>
                  {thread.display.name}
                </Label>
                <Label lines={1} color={palette.muted}>
                  {threadPreview(thread, self.id)}
                </Label>
              </NView>
              <NView style={{ alignItems: 'flex-end', gap: 4 }}>
                {thread.last && (
                  <Label color={palette.muted} size={12}>
                    {when(thread.last.sentAt)}
                  </Label>
                )}
                {thread.unread > 0 && (
                  <NView
                    style={{
                      minWidth: 22,
                      paddingHorizontal: 5,
                      paddingVertical: 3,
                      borderRadius: 12,
                      alignItems: 'center',
                      backgroundColor: palette.accent
                    }}
                  >
                    <Label size={11} color="#FFF" bold>
                      {thread.unread}
                    </Label>
                  </NView>
                )}
              </NView>
            </NPress>
          ))}
          {!threads.length && (
            <NView style={styles.box}>
              <Label color={palette.muted}>{search.trim() ? 'No matching chats' : 'Start a chat with someone on Gather.'}</Label>
            </NView>
          )}
        </NView>
      </NView>
    );
  else if (tab === 'Notifications')
    body = (
      <NView style={{ gap: 15 }}>
        <SectionTitle title="Notifications" wide={wide} />
        <NView style={[styles.card, { overflow: 'hidden' }]}>
          {!activity.length && (
            <NView style={{ ...styles.box, ...styles.row }}>
              <BellIcon size={22} color={palette.accent} />
              <Label color={palette.muted}>You’re all caught up.</Label>
            </NView>
          )}
          {activity.map((item, index) => {
            const Icon = item.kind === 'like' ? HeartIcon : item.kind === 'comment' ? MessageCircleIcon : SendIcon;
            return (
              <NPress
                key={item.id}
                onPress={() => (item.kind === 'chat' ? openChat(item.target) : openComments(item.target))}
                style={[
                  { ...styles.row, gap: 13, padding: 14, backgroundColor: item.seen ? palette.card : palette.tint },
                  index > 0 && styles.divider
                ]}
              >
                <NView
                  style={{ width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.tint }}
                >
                  <Icon size={20} color={palette.accent} />
                </NView>
                <NView style={{ ...styles.fill, gap: 4 }}>
                  <Label bold>
                    {item.actorName}{' '}
                    {item.kind === 'like' ? 'liked your post' : item.kind === 'comment' ? 'commented on your post' : 'sent a message'}
                  </Label>
                  {!!item.detail && (
                    <Label lines={2} color={palette.muted}>
                      {item.detail}
                    </Label>
                  )}
                </NView>
                <Label color={palette.muted} size={12}>
                  {when(item.createdAt)}
                </Label>
              </NPress>
            );
          })}
        </NView>
      </NView>
    );
  else if (tab === 'Account')
    body = (
      <NView style={{ gap: 15 }}>
        <SectionTitle title="Account" wide={wide} />
        <NView style={[styles.card, { overflow: 'hidden' }]}>
          <NView style={{ backgroundColor: palette.dark, padding: compact ? 16 : 22, gap: 15 }}>
            <NView style={{ ...styles.row, gap: 14 }}>
              <Avatar name={self.name} id={self.id} size={60} />
              <NView style={{ ...styles.fill, gap: 4 }}>
                <Label size={26} color="#FFF" tracking={-0.6} bold>
                  {self.name}
                </Label>
                <Label color={palette.light}>@{self.id}</Label>
              </NView>
            </NView>
            {!!self.bio && <Label color={palette.light}>{self.bio}</Label>}
          </NView>
          <NView style={{ ...styles.between, gap: 8, padding: 12 }}>
            <Button label="Edit profile" onPress={() => openScreen('edit-profile')} icon={<PencilIcon size={16} color={palette.accent} />} />
            <Button
              label="Sign out"
              quiet
              onPress={() =>
                void act(inbox.signOut, (ok) => {
                  if (ok) changeTab('Home');
                })
              }
            />
          </NView>
        </NView>
        <Label size={22} bold>
          Your posts
        </Label>
        {feed}
      </NView>
    );
  else if (tab === 'Community' && community)
    body = (
      <NView style={{ gap: 15 }}>
        <NView style={[styles.card, { overflow: 'hidden' }]}>
          {community.image && (
            <NImage
              source={{ uri: imageUrl(community.image) }}
              contentFit="cover"
              style={{ width: '100%', height: Math.min(232, Math.round(contentWidth * 0.43)) }}
            />
          )}
          <NView style={styles.box}>
            <Label size={28} tracking={-0.7} bold>
              {community.name}
            </Label>
            <Label color={palette.muted}>{community.description}</Label>
            <NView style={{ ...styles.between, gap: 8, flexWrap: 'wrap' }}>
              <NView style={{ ...styles.row, gap: 7 }}>
                <UsersIcon size={16} color={palette.accent} />
                <Label color={palette.muted}>{community.members} members</Label>
              </NView>
              {community.joined ? (
                <Button label="Post to community" primary onPress={() => openScreen('compose')} />
              ) : (
                <Button
                  label="Join community"
                  primary
                  onPress={() =>
                    void act(
                      () => change('join', { id: community.id, join: true }),
                      () => setCommunity({ ...community, joined: true, members: community.members + 1 })
                    )
                  }
                />
              )}
            </NView>
          </NView>
        </NView>
        {feed}
      </NView>
    );
  else if (tab === 'Community')
    body = (
      <NView style={{ gap: 15 }}>
        <SectionTitle title="Community" detail="Find groups to join and follow" wide={wide} />
        <NView style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
          {communities.map((item) => (
            <NPress
              key={item.id}
              accessibilityLabel={item.name}
              onPress={() => {
                setPosts([]);
                setCommunity(item);
              }}
              width={communityCardWidth}
              style={[styles.card, { overflow: 'hidden', flexShrink: 0 }]}
            >
              {item.image ? (
                <NImage
                  source={{ uri: imageUrl(item.image) }}
                  contentFit="cover"
                  style={{ width: '100%', height: Math.max(124, Math.round(communityCardWidth * 0.42)) }}
                />
              ) : (
                <NView
                  style={{
                    height: Math.max(124, Math.round(communityCardWidth * 0.42)),
                    backgroundColor: palette.tint,
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <UsersIcon size={32} color={palette.accent} />
                </NView>
              )}
              <NView style={{ ...styles.box, flex: 1 }}>
                <Label size={21} tracking={-0.3} bold>
                  {item.name}
                </Label>
                <Label color={palette.muted}>{item.description}</Label>
                <NView style={{ ...styles.between, gap: 6, marginTop: 'auto' }}>
                  <NView style={{ ...styles.row, gap: 6 }}>
                    <UsersIcon size={16} color={palette.accent} />
                    <Label color={palette.muted} size={13}>
                      {item.members} members{item.joined ? ' · Joined' : ''}
                    </Label>
                  </NView>
                  <ChevronRightIcon size={17} color={palette.muted} />
                </NView>
              </NView>
            </NPress>
          ))}
        </NView>
        {!communities.length && (
          <Panel>
            <Label>Create a community for people who share an interest.</Label>
          </Panel>
        )}
      </NView>
    );
  else
    body = (
      <NView style={{ gap: 17 }}>
        <SectionTitle title="Your timeline" detail="Updates from people and communities" wide={wide} />
        <Panel width={native ? feedWidth : undefined} style={{ ...styles.row, padding: compact ? 11 : 14, gap: 10 }}>
          <Avatar name={self.name} id={self.id} size={40} />
          <NPress
            accessibilityLabel="Write a post"
            onPress={() => openScreen('compose')}
            style={{ ...styles.row, flex: 1, minWidth: 0, height: 44, paddingHorizontal: 11, borderRadius: 11, backgroundColor: palette.bg }}
          >
            <Label color={palette.muted} lines={1}>
              What’s new, {self.name.split(' ')[0]}?
            </Label>
          </NPress>
          <IconButton
            label="Write a photo post"
            onPress={() => {
              openScreen('compose');
              pickPhoto();
            }}
          >
            <ImageIcon color={palette.accent} size={20} />
          </IconButton>
        </Panel>
        {feed}
      </NView>
    );

  const composer = (
    <NView style={{ ...styles.divider, flexShrink: 0, backgroundColor: palette.card }}>
      <NView
        width={composerWidth}
        style={{ alignSelf: native ? 'flex-start' : 'center', marginLeft: native ? (width - composerWidth) / 2 : undefined, padding: 10, gap: 6 }}
      >
        {(reply || edit) && (
          <NView style={{ ...styles.between, gap: 6, backgroundColor: palette.tint, padding: 8, borderRadius: 10 }}>
            <Label size={12} lines={1}>
              {edit ? 'Editing message' : 'Replying to ' + reply?.body}
            </Label>
            <IconButton label="Cancel message action" onPress={clearComposer}>
              <XIcon size={18} color={palette.accent} />
            </IconButton>
          </NView>
        )}
        <NView style={{ ...styles.row, gap: 9 }}>
          <NView style={styles.fill}>
            <NInput
              width={native ? Math.max(0, composerWidth - 114) : undefined}
              placeholder="Write a message"
              value={draft}
              maxLength={2000}
              onChangeText={(value) => {
                setDraft(value);
                if (value) inbox.typing();
              }}
            />
          </NView>
          <Button
            label={edit ? 'Save' : 'Send'}
            icon={<SendIcon size={17} color="#FFF" />}
            primary
            disabled={!draft.trim() || !connected || busy}
            onPress={sendChat}
          />
        </NView>
      </NView>
    </NView>
  );

  return (
    <NView style={{ ...styles.fill, ...safeHorizontal, backgroundColor: palette.bg, paddingTop: insets.top, overflow: 'hidden' }}>
      <NView style={{ ...styles.divider, flexShrink: 0, backgroundColor: palette.card, borderTopWidth: 0, borderBottomWidth: 1 }}>{header}</NView>
      {!connected && (
        <NView style={{ alignItems: 'center', padding: 6, backgroundColor: palette.tint }}>
          <Label color={palette.accent} size={12}>
            {inbox.connection === 'connecting' ? 'Connecting…' : 'Reconnecting…'}
          </Label>
        </NView>
      )}
      <Scroll gutter={gutter} native={native} screenKey={screenKey}>
        <NView
          width={contentWidth}
          style={{
            ...styles.pane,
            width: contentWidth,
            alignSelf: native ? 'flex-start' : 'center',
            marginLeft: insetContent,
            flexDirection: splitFeed ? 'row' : 'column',
            alignItems: splitFeed ? 'flex-start' : 'stretch'
          }}
        >
          <NView width={native ? feedWidth : undefined} style={{ flex: 1, minWidth: 0, gap: 12 }}>
            {error && (
              <Panel style={{ padding: 12 }}>
                <Label width={panelFieldWidth} color={palette.danger}>
                  {error}
                </Label>
              </Panel>
            )}
            {body}
          </NView>
          {splitFeed && (
            <NView width={railWidth} style={{ width: railWidth, flexShrink: 0, gap: 16, paddingTop: 9 }}>
              <Panel style={{ backgroundColor: palette.dark, borderColor: palette.dark, padding: 20, gap: 15 }}>
                <NView style={{ ...styles.row, gap: 12 }}>
                  <Avatar name={self.name} id={self.id} size={48} />
                  <NView style={{ ...styles.fill, gap: 3 }}>
                    <Label color="#FFF" size={19} bold lines={1}>
                      {self.name}
                    </Label>
                    <Label color={palette.light} size={12} lines={1}>
                      @{self.id}
                    </Label>
                  </NView>
                </NView>
                {!!self.bio && (
                  <Label color={palette.light} lines={3}>
                    {self.bio}
                  </Label>
                )}
                <Button label="View account" onPress={() => changeTab('Account')} icon={<ArrowUpRightIcon size={16} color={palette.accent} />} />
              </Panel>
              <Panel style={{ padding: 17, gap: 10 }}>
                <Label size={18} tracking={-0.3} bold>
                  Explore community
                </Label>
                {communities.slice(0, 3).map((item) => (
                  <NPress
                    key={item.id}
                    accessibilityLabel={item.name}
                    onPress={() => {
                      changeTab('Community');
                      setCommunity(item);
                    }}
                    style={{ ...styles.row, ...styles.divider, gap: 10, minHeight: 55, paddingTop: 9 }}
                  >
                    {item.image ? (
                      <NImage source={{ uri: imageUrl(item.image) }} contentFit="cover" style={{ width: 43, height: 43, borderRadius: 10 }} />
                    ) : (
                      <Avatar name={item.name} id={item.id} size={43} />
                    )}
                    <NView style={{ ...styles.fill, gap: 3 }}>
                      <Label bold lines={1}>
                        {item.name}
                      </Label>
                      <Label color={palette.muted} size={12}>
                        {item.members} members
                      </Label>
                    </NView>
                    <ChevronRightIcon size={16} color={palette.muted} />
                  </NPress>
                ))}
                <Button label="Browse communities" onPress={() => changeTab('Community')} />
              </Panel>
            </NView>
          )}
        </NView>
      </Scroll>
      {chatRoom &&
        (native ? (
          <NPage safeArea={false} viewportStyle={{ height: reply || edit ? 134 : 74, flexShrink: 0 }} style={{ flex: 1 }}>
            {composer}
          </NPage>
        ) : (
          composer
        ))}
      <NView
        style={{
          ...styles.divider,
          flexShrink: 0,
          paddingBottom: Math.max(insets.bottom, 5),
          backgroundColor: palette.card
        }}
      >
        <NView
          width={tabWidth}
          style={{
            ...styles.row,
            alignSelf: native ? 'flex-start' : 'center',
            marginLeft: native ? (width - tabWidth) / 2 : undefined,
            paddingHorizontal: 5,
            paddingTop: 5,
            paddingBottom: 2
          }}
        >
          {tabs.map(([name, Icon]) => {
            const selected = name === tab;
            const count = name === 'Notifications' ? unread : name === 'Chats' ? unreadChats : 0;
            return (
              <NPress
                key={name}
                accessibilityRole="tab"
                accessibilityLabel={name}
                accessibilityState={{ selected }}
                onPress={() => changeTab(name)}
                style={{
                  flex: 1,
                  flexBasis: 0,
                  minWidth: 0,
                  height: 53,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  paddingHorizontal: 1
                }}
              >
                <NView
                  style={{
                    width: compact ? 38 : 51,
                    height: 28,
                    position: 'relative',
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderRadius: 10,
                    backgroundColor: selected ? palette.tint : 'transparent'
                  }}
                >
                  <Icon size={20} color={selected ? palette.accent : palette.muted} />
                  {!!count && (
                    <NView
                      style={{ position: 'absolute', right: 3, top: 2, width: 8, height: 8, borderRadius: 4, backgroundColor: palette.danger }}
                    />
                  )}
                </NView>
                <Label size={compact ? 9 : 11} lines={1} bold={selected} color={selected ? palette.accent : palette.muted}>
                  {name}
                </Label>
              </NPress>
            );
          })}
        </NView>
      </NView>
    </NView>
  );
}

function Person({ person, selected, onPress }: { person: Account; selected: boolean; onPress: () => void }) {
  return (
    <NPress
      accessibilityRole="checkbox"
      accessibilityLabel={person.name}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={{ ...styles.row, gap: 10, padding: 8, borderRadius: 12, backgroundColor: selected ? palette.tint : palette.bg }}
    >
      <Avatar name={person.name} id={person.id} size={38} />
      <NView style={{ flex: 1 }}>
        <Label bold>{person.name}</Label>
        <Label size={12} color={palette.muted}>
          @{person.id}
        </Label>
      </NView>
      {selected && <CheckIcon size={18} color={palette.accent} />}
    </NPress>
  );
}
