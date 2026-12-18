import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps as ReactComponentProps, type ReactNode } from 'react';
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
  type ComponentProps,
  type NViewRef
} from 'nayan-ui/components';
import { clipboard } from 'nayan-ui/clipboard';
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
import { Share2Icon } from 'nayan-ui/icons/components/share-2';
import { Trash2Icon } from 'nayan-ui/icons/components/trash-2';
import { UsersIcon } from 'nayan-ui/icons/components/users';
import { XIcon } from 'nayan-ui/icons/components/x';
import type { PickedImage } from 'nayan-ui/image-picker';
import { sharing } from 'nayan-ui/sharing';
import { useIdentityForm } from './forms';
import { useDirectory, useInbox } from './inbox';
import { avatar, memberName, type Account, type ChatMessage } from './models';
import { sharePostImage } from './post-sharing';
import { chatFilters, filterThreads, startsDay, threadPreview, type ChatFilter } from './presentation';
import { palette } from './theme';
import { clockTime, dayLabel, threadTime } from './time';

const styles = {
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  card: { backgroundColor: palette.card, borderColor: palette.line, borderWidth: 1, borderStyle: 'solid', borderRadius: 14, minWidth: 0 },
  box: { padding: 16, gap: 12 },
  fill: { flex: 1, minHeight: 0, minWidth: 0 },
  divider: { borderWidth: 0, borderTopWidth: 1, borderColor: palette.line, borderStyle: 'solid' }
} as const;

const columnGap = 24;
const gridGap = 16;
const communityFilters = [
  { id: 'all', label: 'All communities' },
  { id: 'joined', label: 'Joined' }
] as const;

const tabs = [
  ['Home', HouseIcon],
  ['Community', UsersIcon],
  ['Chats', MessageCircleIcon],
  ['Notifications', BellIcon],
  ['Account', CircleUserRoundIcon]
] as const;
type Tab = (typeof tabs)[number][0];
type Screen = 'compose' | 'new-chat' | 'new-community' | 'comments' | 'edit-profile' | 'delete-message' | 'share-post';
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
  tracking = 0,
  display = false
}: {
  children: ReactNode;
  size?: number;
  color?: string;
  bold?: boolean;
  lines?: number;
  width?: number;
  tracking?: number;
  display?: boolean;
}) {
  return (
    <NText
      width={width}
      numberOfLines={lines}
      className={lines ? `gather-lines-${lines}` : undefined}
      style={{
        maxWidth: '100%',
        flexShrink: 1,
        fontSize: size,
        letterSpacing: tracking,
        color,
        fontWeight: bold ? '700' : '400',
        fontFamily: display ? 'Georgia, serif' : undefined
      }}
    >
      {children}
    </NText>
  );
}

function Brand() {
  return (
    <NView style={{ ...styles.row, gap: 8 }}>
      <NView style={{ width: 36, height: 36, padding: 7, borderRadius: 10, backgroundColor: palette.dark, flexShrink: 0 }}>
        <ApertureIcon color="#FFF" size={22} />
      </NView>
      <Label size={26} tracking={-0.9} bold>
        Gather
      </Label>
    </NView>
  );
}

function SectionTitle({ title, wide }: { title: string; wide: boolean }) {
  return (
    <Label size={wide ? 48 : 33} tracking={wide ? -1.4 : -0.8} display bold>
      {title}
    </Label>
  );
}

function Button({
  label,
  accessibilityLabel = label,
  onPress,
  icon,
  width,
  testID,
  primary = false,
  disabled = false,
  quiet = false,
  danger = false,
  submit = false
}: {
  label: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  icon?: ReactNode;
  width?: number;
  testID?: string;
  primary?: boolean;
  disabled?: boolean;
  quiet?: boolean;
  danger?: boolean;
  submit?: boolean;
}) {
  return (
    <NPress
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      testID={testID}
      type={submit ? 'submit' : undefined}
      width={width}
      onPress={onPress}
      disabled={disabled}
      style={{
        ...styles.row,
        width,
        justifyContent: 'center',
        gap: 7,
        height: 44,
        paddingHorizontal: quiet ? 9 : 16,
        borderRadius: 8,
        backgroundColor: disabled ? palette.line : danger ? palette.danger : primary ? palette.accent : quiet ? 'transparent' : palette.tint
      }}
    >
      {icon}
      <Label color={disabled ? palette.muted : primary || danger ? '#FFF' : palette.accent} bold size={13}>
        {label}
      </Label>
    </NPress>
  );
}

function IconButton({ label, onPress, icon: Icon }: { label: string; onPress: () => void; icon: typeof ImageIcon }) {
  return (
    <NPress
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={{ width: 44, height: 44, padding: 12, borderRadius: 8, backgroundColor: palette.tint, flexShrink: 0 }}
    >
      <Icon size={20} color={palette.accent} />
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
        paddingTop: Math.round(size * 0.29),
        alignItems: 'center',
        borderRadius: size / 2,
        backgroundColor: item.color,
        flexShrink: 0,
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
    <NView width={width} style={[styles.card, styles.box, { width, maxWidth: '100%' }, style]}>
      {children}
    </NView>
  );
}

function Status({ title, detail, icon: Icon }: { title: string; detail?: string; icon?: typeof ImageIcon }) {
  return (
    <NView style={{ padding: 20, gap: 8, alignItems: 'flex-start' }}>
      {Icon && (
        <NView style={{ width: 40, height: 40, padding: 10, borderRadius: 8, backgroundColor: palette.tint }}>
          <Icon size={20} color={palette.accent} />
        </NView>
      )}
      <Label size={16} bold>
        {title}
      </Label>
      {detail && <Label color={palette.muted}>{detail}</Label>}
    </NView>
  );
}

function Filters<T extends string>({
  label,
  options,
  value,
  onChange
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <NView accessibilityLabel={label} style={{ ...styles.row, flexWrap: 'wrap', gap: 6 }}>
      {options.map((option) => (
        <NPress
          key={option.id}
          accessibilityLabel={option.label}
          accessibilityState={{ selected: value === option.id }}
          onPress={() => onChange(option.id)}
          style={{
            ...styles.row,
            height: 44,
            paddingHorizontal: 12,
            borderRadius: 8,
            backgroundColor: value === option.id ? palette.tint : palette.card
          }}
        >
          <Label size={13} bold={value === option.id} color={value === option.id ? palette.accent : palette.muted}>
            {option.label}
          </Label>
        </NPress>
      ))}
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
  const id = useId();
  if (native) return <Control {...props} label={label} />;
  return (
    <NView style={{ gap: 7 }}>
      <NText tag="label" htmlFor={id} style={{ fontSize: 13, fontWeight: '700', color: palette.text }}>
        {label}
      </NText>
      <Control {...props} id={id} accessibilityLabel={label} />
    </NView>
  );
}

function Scroll({
  children,
  gutter,
  native = false,
  screenKey,
  id
}: {
  children: ReactNode;
  gutter: number;
  native?: boolean;
  screenKey: string;
  id?: string;
}) {
  const spacing = { paddingTop: gutter >= 32 ? 28 : 20, paddingBottom: 24, paddingHorizontal: gutter };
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
    <NScrollView key={screenKey} id={id} style={[styles.fill, { overflowY: 'auto', overflowX: 'hidden' }]} contentContainerStyle={spacing}>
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
  const wide = width >= 1056;
  const compact = width < 380;
  const [posts, setPosts] = useState<Post[]>([]);
  const [more, setMore] = useState(false);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [community, setCommunity] = useState<Community>();
  const screenKey = screen ?? (tab === 'Chats' && selectedRoom ? selectedRoom : community ? community.id : tab);
  const [search, setSearch] = useState('');
  const [chatFilter, setChatFilter] = useState<ChatFilter>('all');
  const [communityFilter, setCommunityFilter] = useState<(typeof communityFilters)[number]['id']>('all');
  const [communitiesReady, setCommunitiesReady] = useState(false);
  const [communityError, setCommunityError] = useState('');
  const [activityReady, setActivityReady] = useState(false);
  const [activityError, setActivityError] = useState('');
  const [postTarget, setPostTarget] = useState('');
  const [commentPost, setCommentPost] = useState<Post>();
  const [sharedPost, setSharedPost] = useState<Post>();
  const [comments, setComments] = useState<Comment[]>();
  const [commentError, setCommentError] = useState('');
  const [draft, setDraft] = useState('');
  const [second, setSecond] = useState('');
  const [photo, setPhoto] = useState<PickedImage>();
  const [reply, setReply] = useState<ChatMessage>();
  const [edit, setEdit] = useState<ChatMessage>();
  const [actions, setActions] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedError, setFeedError] = useState('');
  const messageScrollId = useId();
  const lastMessageRoom = useRef('');

  const gutter = wide ? 32 : compact ? 16 : 20;
  const shellWidth = Math.max(0, Math.min(wide ? 1120 : 760, width - 2 * gutter));
  const shellLeft = (width - shellWidth) / 2;
  const railWidth = 304;
  const mainWidth = wide ? shellWidth - railWidth - columnGap : shellWidth;
  const home = tab === 'Home' && !screen;
  const splitFeed = wide && home;
  const accountHome = tab === 'Account' && !screen;
  const splitAccount = wide && accountHome;
  const desktopChats = wide && !native && tab === 'Chats' && !screen;
  const chatRailWidth = 336;
  const fullWidthList = !screen && ((tab === 'Community' && !community) || (tab === 'Chats' && !selectedRoom) || tab === 'Notifications');
  const contentWidth = fullWidthList ? shellWidth : mainWidth;
  const photoWidth = Math.max(0, mainWidth - 34);
  const actionWidth = Math.max(0, (photoWidth - 12) / 3);
  const compactActions = mainWidth < 480;
  const feedImageHeight = Math.max(136, Math.min(372, Math.round(photoWidth * (wide ? 0.54 : 0.6))));
  const authWidth = Math.min(shellWidth, 460);
  const authFieldWidth = native ? Math.max(0, authWidth - 42) : undefined;
  const splitAuth = wide && !native;
  const authPageWidth = splitAuth ? Math.min(1016, shellWidth) : authWidth;
  const panelFieldWidth = native ? Math.max(0, contentWidth - 34) : undefined;
  const tabWidth = Math.min(width, wide ? 810 : 600);
  const communityColumns = wide ? 3 : shellWidth >= 620 ? 2 : 1;
  const communityCardWidth = (shellWidth - (communityColumns - 1) * gridGap) / communityColumns;
  const safeHorizontal = { paddingLeft: insets.left, paddingRight: insets.right };

  const connected = inbox.connection === 'online';
  const signedIn = Boolean(inbox.user);
  const { socialRequest } = inbox;
  const unread = activity.filter((item) => !item.seen).length;
  const unreadChats = inbox.threads.reduce((sum, thread) => sum + thread.unread, 0);
  const imageUrl = (file: string) => endpoint + '/images/' + encodeURIComponent(file);
  const featuredCommunity = communities.find((item) => !item.joined) ?? communities[0];
  const visibleCommunities = communityFilter === 'joined' ? communities.filter((item) => item.joined) : communities;
  const lastMessage = inbox.messages.at(-1);

  useLayoutEffect(() => {
    if (native || !lastMessage || tab !== 'Chats' || !selectedRoom || screen) return;
    const viewport = document.getElementById(messageScrollId);
    if (!viewport) return;
    const roomChanged = lastMessageRoom.current !== lastMessage.roomId;
    const nearEnd = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < 112;
    if (roomChanged || lastMessage.sender === inbox.user?.id || nearEnd) viewport.scrollTop = viewport.scrollHeight;
    lastMessageRoom.current = lastMessage.roomId;
  }, [desktopChats, inbox.conversation?.room.id, inbox.user?.id, lastMessage, messageScrollId, native, screen, selectedRoom, tab]);

  useEffect(() => {
    if (tab !== 'Chats' || !selectedRoom || screen) lastMessageRoom.current = '';
  }, [screen, selectedRoom, tab]);

  useEffect(() => {
    if (!connected) return;
    let active = true;
    socialRequest<Community[]>('social:communities')
      .then((data) => {
        if (active) {
          setCommunities(data);
          setCommunityError('');
          setCommunitiesReady(true);
        }
      })
      .catch((error) => {
        if (active) {
          setCommunityError(error.message);
          setCommunitiesReady(true);
        }
      });
    socialRequest<Activity[]>('social:activity')
      .then((data) => {
        if (active) {
          setActivity(data);
          setActivityError('');
          setActivityReady(true);
        }
      })
      .catch((error) => {
        if (active) {
          setActivityError(error.message);
          setActivityReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, [connected, inbox.socialRevision, socialRequest]);

  useEffect(() => {
    if (!connected || screen !== 'comments' || !postTarget) return;
    let active = true;
    socialRequest<Comment[]>('social:comments', { id: postTarget })
      .then((result) => {
        if (active) {
          setComments(result);
          setCommentError('');
        }
      })
      .catch((error) => {
        if (active) {
          setCommentError(error.message);
          setComments([]);
        }
      });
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
        setFeedError('');
        setMore(data.hasMore);
      })
      .catch((error) => {
        if (active) setFeedError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [connected, feedScope, inbox.socialRevision, myPosts, socialRequest, tab]);

  useEffect(() => {
    if (signedIn) return;
    setPosts([]);
    setActivity([]);
    setCommunity(undefined);
    setCommunities([]);
    setSharedPost(undefined);
    setCommunitiesReady(false);
    setActivityReady(false);
    setActivityError('');
    setCommunityError('');
    setFeedError('');
    setCommunityFilter('all');
    setChatFilter('all');
    setSearch('');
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
    setSharedPost(undefined);
    setProblem('');
    inbox.clearProblem();
    setActions('');
    setReply(undefined);
    setEdit(undefined);
  }

  function changeTab(next: Tab) {
    if (next !== tab || community) {
      setPosts([]);
      setMore(false);
      setFeedError('');
      if (next === 'Home' || next === 'Account') setLoading(true);
    }
    setTab(next);
    setScreen(undefined);
    setCommunity(undefined);
    selectRoom('');
    clearComposer();
  }

  function openCommunity(item: Community) {
    changeTab('Community');
    setPosts([]);
    setLoading(true);
    setCommunity(item);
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
    if (tab !== 'Chats') setSearch('');
    setTab('Chats');
    setScreen(undefined);
    clearComposer();
    selectRoom(id);
    inbox.selectRoom(id);
  }

  function sendChat() {
    if (!draft.trim() || !connected) return;
    void act(
      () => (edit ? inbox.editMessage(edit.id, draft) : inbox.send(draft, reply?.id)),
      (ok) => {
        if (ok) clearComposer();
      }
    );
  }

  function openComments(id: string, post?: Post) {
    setPostTarget(id);
    setCommentPost(post);
    setComments(undefined);
    setCommentError('');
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
                <NView
                  tag={native ? undefined : 'form'}
                  onSubmit={native ? undefined : () => void form.submit()}
                  style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
                >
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
                    maxLength={32}
                  />
                  <Field
                    native={native}
                    label="Password"
                    width={authFieldWidth}
                    value={form.credentials.password}
                    onChangeText={(value) => form.change('password', value)}
                    maxLength={128}
                    secureTextEntry
                    type="password"
                    autoComplete={form.register ? 'new-password' : 'current-password'}
                  />
                  {form.register && (
                    <Label width={authFieldWidth} color={palette.muted} size={12}>
                      Use 12 to 128 characters for your password.
                    </Label>
                  )}
                  {error && (
                    <NView role="alert" style={{ padding: 12, borderRadius: 8, backgroundColor: '#FFF0F2' }}>
                      <Label width={native ? Math.max(0, authWidth - 66) : undefined} color={palette.danger}>
                        {error}
                      </Label>
                    </NView>
                  )}
                  <Button
                    primary
                    width={authFieldWidth}
                    testID="identity-submit"
                    label={form.busy ? (form.register ? 'Creating account…' : 'Signing in…') : form.register ? 'Create account' : 'Sign in'}
                    disabled={
                      form.busy || !form.credentials.username.trim() || !form.credentials.password || (form.register && !form.credentials.name.trim())
                    }
                    submit={!native}
                    onPress={native ? () => void form.submit() : undefined}
                  />
                </NView>
                <Button
                  quiet
                  width={authFieldWidth}
                  label={form.register ? 'Back to sign in' : 'Create an account'}
                  onPress={() => {
                    inbox.clearProblem();
                    form.toggle();
                  }}
                />
              </Panel>
            )}
          </NView>
        </Scroll>
      </NView>
    );

  const feed = (
    <NView style={{ minWidth: 0, gap: 16 }}>
      {!posts.length && (
        <NView style={styles.card}>
          <Status
            title={loading ? 'Loading posts…' : feedError ? 'Couldn’t load posts' : 'No posts yet'}
            detail={
              loading ? undefined : feedError || (myPosts ? 'Your published updates will appear here.' : 'Share an update to start the conversation.')
            }
            icon={loading ? undefined : MessageCircleIcon}
          />
        </NView>
      )}
      {posts.map((item) => (
        <NView
          key={item.id}
          width={native ? mainWidth : undefined}
          style={[styles.card, { width: native ? mainWidth : undefined, gap: 12, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 }]}
        >
          <NView style={{ ...styles.row, gap: 12 }}>
            <Avatar name={item.authorName} id={item.authorId} size={40} />
            <NView style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Label size={15} bold lines={1}>
                {item.authorName}
              </Label>
              {item.communityName && !feedScope && (
                <Label size={12} color={palette.accent} lines={1}>
                  {item.communityName}
                </Label>
              )}
            </NView>
            <Label color={palette.muted} size={12} lines={1}>
              {when(item.createdAt)}
            </Label>
          </NView>
          {!!item.body && <Label size={15}>{item.body}</Label>}
          {item.image && (
            <NImage
              source={{ uri: imageUrl(item.image) }}
              alt={'Photo shared by ' + item.authorName}
              contentFit="cover"
              style={{ width: native ? photoWidth : '100%', height: feedImageHeight, borderRadius: 8, backgroundColor: palette.bg }}
            />
          )}
          <NView width={photoWidth} style={{ ...styles.row, ...styles.divider, width: photoWidth, justifyContent: 'space-between', gap: 6 }}>
            <Button
              width={actionWidth}
              label={compactActions ? String(item.likes) : item.likes + (item.likes === 1 ? ' like' : ' likes')}
              accessibilityLabel={item.likes + (item.likes === 1 ? ' like' : ' likes')}
              quiet
              icon={<HeartIcon size={17} color={item.liked ? palette.danger : palette.accent} />}
              onPress={() => void act(() => change('like', { id: item.id, like: !item.liked }))}
            />
            <Button
              width={actionWidth}
              label={compactActions ? String(item.comments) : item.comments + (item.comments === 1 ? ' comment' : ' comments')}
              accessibilityLabel={item.comments + (item.comments === 1 ? ' comment' : ' comments')}
              quiet
              icon={<MessageCircleIcon size={17} color={palette.accent} />}
              onPress={() => openComments(item.id, item)}
            />
            <Button
              width={actionWidth}
              label="Share"
              accessibilityLabel={'Share post by ' + item.authorName}
              quiet
              icon={<Share2Icon size={17} color={palette.accent} />}
              onPress={() => {
                openScreen('share-post');
                setSharedPost(item);
              }}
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
    <NView style={{ gap: 16 }}>
      <Panel>
        <Label size={20} bold>
          Choose people
        </Label>
        <NInput
          width={panelFieldWidth}
          accessibilityLabel="Search people"
          placeholder="Search by name or username"
          value={directory.query}
          onChangeText={directory.setQuery}
        />
        {directory.selected.length > 0 && (
          <NView style={{ ...styles.row, flexWrap: 'wrap', gap: 6 }}>
            {directory.selected.map((person) => (
              <Button
                key={person.id}
                label={'Remove ' + person.name}
                onPress={() => directory.toggle(person)}
                icon={<XIcon size={14} color={palette.accent} />}
              />
            ))}
          </NView>
        )}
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
          width={panelFieldWidth}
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
      <NView style={[styles.card, { overflow: 'hidden' }]}>
        {directory.error && <Status title="Couldn’t load people" detail={directory.error} />}
        {!directory.error && !directory.people.length && <Status title={directory.loading ? 'Searching…' : 'No people found'} icon={UsersIcon} />}
        {directory.people.map((person, index) => (
          <Person
            key={person.id}
            person={person}
            divided={index > 0}
            selected={directory.selected.some((item) => item.id === person.id)}
            onPress={() => directory.toggle(person)}
          />
        ))}
      </NView>
    </NView>
  );

  const conversation = inbox.conversation;
  const chatRoom = Boolean(selectedRoom && conversation && tab === 'Chats' && !screen);
  const typing =
    chatRoom && conversation && inbox.activity?.roomId === conversation.room.id
      ? memberName(conversation.room, inbox.activity.account) + ' is typing…'
      : '';
  const peer = conversation?.room.members.find((member) => member.id !== self.id);
  const threads = filterThreads(inbox.threads, search, chatFilter);
  const chatStatus = conversation?.room.name ? conversation.room.members.length + ' members' : peer?.online ? 'Online' : 'Direct message';
  const chatSearch = (
    <NView style={{ padding: 12, gap: 8 }}>
      <NInput
        width={native ? Math.max(0, contentWidth - 26) : undefined}
        accessibilityLabel="Search chats"
        placeholder="Search chats"
        value={search}
        onChangeText={setSearch}
      />
      <Filters label="Chat filters" options={chatFilters} value={chatFilter} onChange={setChatFilter} />
    </NView>
  );

  const chatThreads = (
    <NView>
      {threads.map((thread) => {
        const active = thread.room.id === conversation?.room.id && Boolean(selectedRoom);
        const participant = thread.room.members.find((member) => member.id !== self.id);
        return (
          <NPress
            key={thread.room.id}
            accessibilityLabel={thread.display.name}
            accessibilityState={{ selected: active }}
            onPress={() => openChat(thread.room.id)}
            style={{ ...styles.row, ...styles.divider, padding: 12, gap: 10, backgroundColor: active ? palette.tint : palette.card }}
          >
            <Avatar name={thread.display.name} id={thread.room.name ? thread.room.id : (participant?.id ?? thread.room.id)} size={40} />
            <NView style={{ ...styles.fill, gap: 4 }}>
              <Label size={15} lines={1} bold>
                {thread.display.name}
              </Label>
              <Label size={13} lines={1} color={palette.muted}>
                {threadPreview(thread, self.id)}
              </Label>
            </NView>
            <NView style={{ alignItems: 'flex-end', alignSelf: 'flex-start', gap: 4 }}>
              {thread.last && (
                <Label color={palette.muted} size={11}>
                  {when(thread.last.sentAt)}
                </Label>
              )}
              {thread.unread > 0 && (
                <NView
                  style={{
                    minWidth: 22,
                    paddingHorizontal: 6,
                    paddingVertical: 3,
                    borderRadius: 12,
                    alignItems: 'center',
                    backgroundColor: palette.accent
                  }}
                >
                  <Label size={11} color="#FFF" bold>
                    {thread.unread > 99 ? '99+' : thread.unread}
                  </Label>
                </NView>
              )}
            </NView>
          </NPress>
        );
      })}
      {!threads.length && (
        <Status
          title={search.trim() ? 'No matching chats' : chatFilter === 'unread' ? 'No unread chats' : 'No chats yet'}
          detail={search.trim() ? 'Try a different name or message.' : chatFilter === 'all' ? 'Use New chat to find someone on Gather.' : undefined}
          icon={MessageCircleIcon}
        />
      )}
    </NView>
  );

  const header = (
    <NView
      width={shellWidth}
      style={{
        ...styles.between,
        width: shellWidth,
        alignSelf: 'center',
        height: wide ? 72 : 60,
        gap: 12
      }}
    >
      {screen || (chatRoom && !desktopChats) || (tab === 'Community' && community) ? (
        <>
          <IconButton
            label="Back"
            icon={ArrowLeftIcon}
            onPress={() => {
              if (screen) setScreen(undefined);
              else if (chatRoom) selectRoom('');
              else setCommunity(undefined);
              clearComposer();
            }}
          />
          <NView style={{ flex: 1, minWidth: 0, gap: 1 }}>
            <Label size={19} bold lines={1}>
              {screen
                ? {
                    compose: 'New post',
                    'new-chat': 'New chat',
                    'new-community': 'Create community',
                    comments: 'Comments',
                    'edit-profile': 'Edit profile',
                    'delete-message': 'Delete message',
                    'share-post': 'Share post'
                  }[screen]
                : chatRoom
                  ? conversation?.display.name
                  : 'Community'}
            </Label>
            {chatRoom && (
              <Label color={palette.muted} size={12}>
                {typing || chatStatus}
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
          {tab === 'Account' && (
            <Button label="Edit profile" onPress={() => openScreen('edit-profile')} icon={<PencilIcon size={16} color={palette.accent} />} />
          )}
          {tab === 'Community' && (
            <Button
              label={compact ? 'Create' : 'Create community'}
              primary
              onPress={() => openScreen('new-community')}
              icon={<PlusIcon size={18} color="#FFF" />}
            />
          )}
        </>
      )}
    </NView>
  );

  const profile = (
    <NView style={[styles.card, { overflow: 'hidden' }]}>
      <NView style={{ backgroundColor: palette.dark, padding: 16, gap: 16 }}>
        <NView style={{ ...styles.row, gap: 12 }}>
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
      <NView style={{ ...styles.row, justifyContent: 'flex-end', paddingHorizontal: 16, paddingVertical: 4 }}>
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
  );

  const messageHistory = conversation && (
    <NView style={{ gap: 8, width: '100%' }}>
      {inbox.hasMore && <Button label="Load earlier messages" disabled={inbox.historyBusy} onPress={() => void inbox.older()} />}
      {!inbox.messages.length && (
        <Panel>
          <Label color={palette.muted}>{inbox.historyBusy ? 'Loading messages…' : 'Say hello to start the chat.'}</Label>
        </Panel>
      )}
      {inbox.messages.map((message, index) => {
        const own = message.sender === self.id;
        const read = conversation.room.members.filter((member) => member.id !== self.id).every((member) => member.readSequence >= message.sequence);
        return (
          <NView key={message.id} style={{ gap: 8 }}>
            {startsDay(message.sentAt, inbox.messages[index - 1]?.sentAt) && (
              <NView style={{ alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, backgroundColor: palette.card }}>
                <Label size={12} bold color={palette.muted}>
                  {dayLabel(message.sentAt)}
                </Label>
              </NView>
            )}
            <NView style={{ alignSelf: own ? 'flex-end' : 'flex-start', maxWidth: '86%', gap: 4 }}>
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
                  <NView style={{ borderLeftColor: palette.accent, borderWidth: 0, borderLeftWidth: 3, borderStyle: 'solid', paddingLeft: 8 }}>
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
          </NView>
        );
      })}
    </NView>
  );

  let body: ReactNode;
  if (screen === 'new-chat') body = directoryContent;
  else if (screen === 'share-post' && sharedPost)
    body = (
      <SharePreview
        key={sharedPost.id}
        post={sharedPost}
        image={sharedPost.image ? imageUrl(sharedPost.image) : undefined}
        native={native}
        width={contentWidth}
        canCapture={frame.height - insets.top - insets.bottom >= 550}
      />
    );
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
        <NTextarea
          width={panelFieldWidth}
          accessibilityLabel="Post text"
          placeholder="What’s new?"
          value={draft}
          onChangeText={setDraft}
          maxLength={1200}
          rows={6}
          numberOfLines={5}
        />
        {photo && (
          <NView style={{ gap: 7 }}>
            <NImage source={{ uri: photo.uri }} contentFit="cover" style={{ width: panelFieldWidth ?? '100%', height: 200, borderRadius: 8 }} />
            <Button quiet label="Remove photo" onPress={() => setPhoto(undefined)} />
          </NView>
        )}
        <NView style={{ ...styles.between, ...styles.divider, gap: 8, flexWrap: 'wrap', paddingTop: 12 }}>
          <Button
            label={photo ? 'Replace photo' : 'Add photo'}
            icon={<ImageIcon size={17} color={palette.accent} />}
            disabled={busy}
            onPress={pickPhoto}
          />
          <NView style={{ ...styles.row, gap: 8 }}>
            <Label size={11} color={palette.muted}>
              {draft.length}/1200
            </Label>
            <Button label="Publish" primary disabled={!connected || busy || (!draft.trim() && !photo)} onPress={post} />
          </NView>
        </NView>
      </Panel>
    );
  else if (screen === 'edit-profile')
    body = (
      <Panel>
        <NView style={{ ...styles.row, gap: 12, paddingBottom: 8 }}>
          <Avatar name={draft.trim() || self.name} id={self.id} size={48} />
          <NView style={{ ...styles.fill, gap: 4 }}>
            <Label size={16} bold>
              {draft.trim() || self.name}
            </Label>
            <Label color={palette.muted}>@{self.id}</Label>
          </NView>
        </NView>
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
        <Label size={12} color={palette.muted}>
          {second.length}/160
        </Label>
        <Button
          label={busy ? 'Saving…' : 'Save profile'}
          width={panelFieldWidth}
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
        <Field
          native={native}
          multiline
          width={panelFieldWidth}
          label="Description"
          value={second}
          onChangeText={setSecond}
          maxLength={220}
          rows={4}
          numberOfLines={4}
        />
        <Label size={12} color={palette.muted}>
          {second.length}/220
        </Label>
        <Button
          label="Create community"
          width={panelFieldWidth}
          primary
          disabled={!draft.trim() || !second.trim() || !connected || busy}
          onPress={() =>
            void act(
              () => change<{ id: string }>('create-community', { name: draft, description: second }),
              ({ id }) => openCommunity({ id, name: draft.trim(), description: second.trim(), image: null, members: 1, joined: true })
            )
          }
        />
      </Panel>
    );
  else if (screen === 'comments')
    body = (
      <NView style={{ gap: 16 }}>
        {commentPost && (
          <Panel style={{ backgroundColor: palette.tint }}>
            <NView style={{ ...styles.row, gap: 10 }}>
              <Avatar name={commentPost.authorName} id={commentPost.authorId} size={36} />
              <NView style={{ ...styles.fill, gap: 3 }}>
                <Label bold>{commentPost.authorName}</Label>
                <Label color={palette.muted} size={12}>
                  {commentPost.communityName ?? when(commentPost.createdAt)}
                </Label>
              </NView>
            </NView>
            {commentPost.body && <Label lines={4}>{commentPost.body}</Label>}
          </Panel>
        )}
        <NView style={[styles.card, { overflow: 'hidden' }]}>
          {!comments?.length && (
            <Status
              title={commentError ? 'Couldn’t load comments' : comments ? 'No comments yet' : 'Loading comments…'}
              detail={commentError || undefined}
              icon={comments ? MessageCircleIcon : undefined}
            />
          )}
          {comments?.map((comment, index) => (
            <NView key={comment.id} style={[{ ...styles.row, gap: 10, alignItems: 'flex-start', padding: 16 }, index > 0 && styles.divider]}>
              <Avatar name={comment.authorName} id={comment.authorId} size={36} />
              <NView style={{ ...styles.fill, gap: 5 }}>
                <NView style={{ ...styles.between, gap: 8 }}>
                  <Label bold>{comment.authorName}</Label>
                  <Label color={palette.muted} size={12}>
                    {when(comment.createdAt)}
                  </Label>
                </NView>
                <Label>{comment.body}</Label>
              </NView>
            </NView>
          ))}
        </NView>
        <Panel>
          <NTextarea
            width={panelFieldWidth}
            accessibilityLabel="Add a comment"
            placeholder="Add a comment"
            value={draft}
            onChangeText={setDraft}
            maxLength={800}
            rows={2}
            numberOfLines={2}
          />
          <Button
            label={busy ? 'Sending…' : 'Send comment'}
            width={panelFieldWidth}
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
      </NView>
    );
  else if (screen === 'delete-message')
    body = (
      <Panel>
        <Label bold size={18}>
          Remove this message for everyone in the chat?
        </Label>
        <Button
          label="Delete message"
          width={panelFieldWidth}
          danger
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
          width={panelFieldWidth}
          quiet
          onPress={() => {
            setScreen(undefined);
            clearComposer();
          }}
        />
      </Panel>
    );
  else if (chatRoom && conversation) body = messageHistory;
  else if (tab === 'Chats')
    body = (
      <NView style={{ gap: 16 }}>
        <SectionTitle title="Chats" wide={wide} />
        <NView style={[styles.card, { overflow: 'hidden' }]}>
          {chatSearch}
          {chatThreads}
        </NView>
      </NView>
    );
  else if (tab === 'Notifications')
    body = (
      <NView style={{ gap: 16 }}>
        <NView style={{ ...styles.between, gap: 8, flexWrap: 'wrap' }}>
          <SectionTitle title="Notifications" wide={wide} />
          {unread > 0 && (
            <Button
              label="Mark all as read"
              onPress={() => void act(() => change('seen'))}
              icon={<CheckCheckIcon size={16} color={palette.accent} />}
              disabled={!connected || busy}
            />
          )}
        </NView>
        {!activity.length && (
          <NView style={styles.card}>
            <Status
              title={activityError ? 'Couldn’t load notifications' : activityReady ? 'You’re all caught up' : 'Loading notifications…'}
              icon={activityReady ? BellIcon : undefined}
              detail={activityError || (activityReady ? 'Replies, likes, and new messages will appear here.' : undefined)}
            />
          </NView>
        )}
        {Array.from(
          activity.reduce((groups, item) => {
            const date = dayLabel(Number(item.createdAt));
            const group = groups.get(date) ?? [];
            group.push(item);
            groups.set(date, group);
            return groups;
          }, new Map<string, Activity[]>())
        ).map(([date, items]) => (
          <NView key={date} style={{ gap: 8 }}>
            <Label bold size={13} color={palette.muted}>
              {date}
            </Label>
            <NView style={[styles.card, { overflow: 'hidden' }]}>
              {items.map((item, index) => {
                const Icon = item.kind === 'like' ? HeartIcon : item.kind === 'comment' ? MessageCircleIcon : SendIcon;
                const description =
                  item.actorName +
                  (item.kind === 'like' ? ' liked your post' : item.kind === 'comment' ? ' commented on your post' : ' sent a message');
                return (
                  <NPress
                    key={item.id}
                    accessibilityLabel={description}
                    onPress={() => (item.kind === 'chat' ? openChat(item.target) : openComments(item.target))}
                    style={[
                      { ...styles.row, gap: 12, padding: 16, backgroundColor: item.seen ? palette.card : palette.tint },
                      index > 0 && styles.divider
                    ]}
                  >
                    <NView
                      style={{
                        width: 40,
                        height: 40,
                        padding: 10,
                        borderRadius: 8,
                        flexShrink: 0,
                        backgroundColor: item.seen ? palette.tint : palette.card
                      }}
                    >
                      <Icon size={20} color={palette.accent} />
                    </NView>
                    <NView style={{ ...styles.fill, gap: 4 }}>
                      <Label bold>{description}</Label>
                      {!!item.detail && (
                        <Label lines={2} color={palette.muted}>
                          {item.detail}
                        </Label>
                      )}
                    </NView>
                    <NView style={{ alignItems: 'flex-end', gap: 6 }}>
                      <Label color={palette.muted} size={12}>
                        {when(item.createdAt)}
                      </Label>
                      {!item.seen && <NView style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: palette.accent }} />}
                    </NView>
                  </NPress>
                );
              })}
            </NView>
          </NView>
        ))}
      </NView>
    );
  else if (tab === 'Account')
    body = (
      <NView style={{ gap: 16 }}>
        {!splitAccount && profile}
        <Label size={22} bold>
          Your posts
        </Label>
        {feed}
      </NView>
    );
  else if (tab === 'Community' && community)
    body = (
      <NView style={{ gap: 16 }}>
        <NView style={[styles.card, { overflow: 'hidden' }]}>
          {community.image ? (
            <NImage
              source={{ uri: imageUrl(community.image) }}
              contentFit="cover"
              style={{
                width: native ? contentWidth - 2 : '100%',
                height: Math.min(220, Math.round(contentWidth * 0.4)),
                backgroundColor: palette.tint
              }}
            />
          ) : (
            <NView style={{ padding: 16, backgroundColor: palette.tint }}>
              <UsersIcon size={32} color={palette.accent} />
            </NView>
          )}
          <NView style={styles.box}>
            <Label size={28} tracking={-0.7} bold>
              {community.name}
            </Label>
            <Label color={palette.muted}>{community.description}</Label>
            <NView style={{ ...styles.between, gap: 8, flexWrap: 'wrap' }}>
              <NView style={{ ...styles.row, gap: 7 }}>
                <UsersIcon size={16} color={palette.accent} />
                <Label color={palette.muted}>
                  {community.members} {community.members === 1 ? 'member' : 'members'}
                  {community.joined ? ' · Joined' : ''}
                </Label>
              </NView>
              {community.joined ? (
                <Button label="Post to community" primary onPress={() => openScreen('compose')} />
              ) : (
                <Button
                  label="Join community"
                  primary
                  disabled={!connected || busy}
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
      <NView style={{ gap: 16 }}>
        <SectionTitle title="Community" wide={wide} />
        <Filters label="Community filters" options={communityFilters} value={communityFilter} onChange={setCommunityFilter} />
        <NView style={{ flexDirection: 'row', flexWrap: 'wrap', gap: gridGap, justifyContent: 'flex-start', alignItems: 'stretch' }}>
          {visibleCommunities.map((item) => (
            <NPress
              key={item.id}
              accessibilityLabel={item.name}
              onPress={() => openCommunity(item)}
              width={communityCardWidth}
              style={[styles.card, { width: communityCardWidth, overflow: 'hidden', flexShrink: 0 }]}
            >
              {item.image ? (
                <NImage
                  source={{ uri: imageUrl(item.image) }}
                  contentFit="cover"
                  style={{
                    width: native ? communityCardWidth - 2 : '100%',
                    height: Math.round(communityCardWidth * (communityColumns === 1 ? 0.4 : 0.5))
                  }}
                />
              ) : (
                <NView
                  style={{
                    height: Math.round(communityCardWidth * (communityColumns === 1 ? 0.4 : 0.5)),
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
                <Label color={palette.muted} lines={3}>
                  {item.description}
                </Label>
                <NView style={{ ...styles.between, gap: 6, marginTop: 'auto' }}>
                  <NView style={{ ...styles.row, gap: 6 }}>
                    <UsersIcon size={16} color={palette.accent} />
                    <Label color={palette.muted} size={13}>
                      {item.members} {item.members === 1 ? 'member' : 'members'}
                      {item.joined ? ' · Joined' : ''}
                    </Label>
                  </NView>
                  <ChevronRightIcon size={17} color={palette.muted} />
                </NView>
              </NView>
            </NPress>
          ))}
        </NView>
        {!visibleCommunities.length && (
          <NView style={styles.card}>
            <Status
              title={
                communityError
                  ? 'Couldn’t load communities'
                  : !communitiesReady
                    ? 'Loading communities…'
                    : communityFilter === 'joined'
                      ? 'No joined communities'
                      : 'No communities yet'
              }
              detail={
                communityError ||
                (!communitiesReady
                  ? undefined
                  : communityFilter === 'joined'
                    ? 'Browse all communities to find one to join.'
                    : 'Create a community for people who share an interest.')
              }
              icon={communitiesReady ? UsersIcon : undefined}
            />
          </NView>
        )}
      </NView>
    );
  else
    body = (
      <NView style={{ gap: 16 }}>
        <Panel width={native ? mainWidth : undefined} style={{ ...styles.row, padding: 16, gap: 12 }}>
          <Avatar name={self.name} id={self.id} size={40} />
          <NPress
            accessibilityLabel="Write a post"
            onPress={() => openScreen('compose')}
            style={{ ...styles.row, flex: 1, minWidth: 0, height: 44, paddingHorizontal: 12, borderRadius: 8, backgroundColor: palette.bg }}
          >
            <Label color={palette.muted} lines={1}>
              What’s new, {self.name.split(' ')[0]}?
            </Label>
          </NPress>
          <IconButton
            label="Write a photo post"
            icon={ImageIcon}
            onPress={() => {
              openScreen('compose');
              pickPhoto();
            }}
          />
        </Panel>
        {feed}
      </NView>
    );

  const composer = (
    <NView style={{ ...styles.divider, flexShrink: 0, backgroundColor: palette.card }}>
      <NView
        width={desktopChats ? undefined : mainWidth}
        style={{
          width: desktopChats ? '100%' : mainWidth,
          marginLeft: desktopChats ? undefined : shellLeft,
          paddingHorizontal: desktopChats ? 16 : 0,
          paddingVertical: 10,
          gap: 8
        }}
      >
        {(reply || edit) && (
          <NView style={{ ...styles.between, gap: 6, backgroundColor: palette.tint, padding: 8, borderRadius: 10 }}>
            <Label size={12} lines={1}>
              {edit ? 'Editing message' : 'Replying to ' + reply?.body}
            </Label>
            <IconButton label="Cancel message action" icon={XIcon} onPress={clearComposer} />
          </NView>
        )}
        <NView tag={native ? undefined : 'form'} onSubmit={native ? undefined : sendChat} style={{ ...styles.row, display: 'flex', gap: 8 }}>
          <NView style={styles.fill}>
            <NInput
              width={native ? Math.max(0, mainWidth - 104) : undefined}
              accessibilityLabel="Write a message"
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
            width={96}
            label={edit ? 'Save' : 'Send'}
            icon={<SendIcon size={17} color={!draft.trim() || !connected || busy ? palette.muted : '#FFF'} />}
            primary
            disabled={!draft.trim() || !connected || busy}
            submit={!native}
            onPress={native ? sendChat : undefined}
          />
        </NView>
      </NView>
    </NView>
  );

  const desktopInbox = (
    <NView style={{ ...styles.fill, width: shellWidth, alignSelf: 'center', paddingTop: 28, paddingBottom: 24, gap: 16 }}>
      <SectionTitle title="Chats" wide={wide} />
      {error && <Label color={palette.danger}>{error}</Label>}
      <NView style={{ ...styles.fill, flexDirection: 'row', gap: gridGap }}>
        <NView style={[styles.card, { width: chatRailWidth, flexShrink: 0, minHeight: 0, overflow: 'hidden' }]}>
          {chatSearch}
          <NScrollView style={{ ...styles.fill, overflowY: 'auto' }}>{chatThreads}</NScrollView>
        </NView>
        <NView style={[styles.card, styles.fill, { overflow: 'hidden', backgroundColor: palette.bg }]}>
          {chatRoom && conversation ? (
            <>
              <NView style={{ ...styles.row, gap: 12, padding: 16, backgroundColor: palette.card }}>
                <Avatar
                  name={conversation.display.name}
                  id={conversation.room.name ? conversation.room.id : (peer?.id ?? conversation.room.id)}
                  size={40}
                />
                <NView style={{ ...styles.fill, gap: 3 }}>
                  <Label size={17} bold>
                    {conversation.display.name}
                  </Label>
                  <Label size={12} color={palette.muted}>
                    {typing || chatStatus}
                  </Label>
                </NView>
              </NView>
              <NScrollView
                key={selectedRoom}
                id={messageScrollId}
                style={{ ...styles.fill, overflowY: 'auto' }}
                contentContainerStyle={{ padding: 16 }}
              >
                {messageHistory}
              </NScrollView>
              {composer}
            </>
          ) : (
            <NView style={{ ...styles.fill, justifyContent: 'center', alignItems: 'center', backgroundColor: palette.card }}>
              <Status
                title={selectedRoom ? 'Opening chat…' : 'Choose a conversation'}
                detail={selectedRoom ? undefined : 'Select a chat from the list to read and reply.'}
                icon={MessageCircleIcon}
              />
            </NView>
          )}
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
      {desktopChats ? (
        desktopInbox
      ) : (
        <Scroll gutter={gutter} native={native} screenKey={screenKey} id={chatRoom ? messageScrollId : undefined}>
          <NView
            width={shellWidth}
            style={{ width: shellWidth, alignSelf: native ? 'flex-start' : 'center', marginLeft: native ? shellLeft - gutter : undefined, gap: 16 }}
          >
            {(home || accountHome) && <SectionTitle title={home ? 'Your timeline' : 'Account'} wide={wide} />}
            <NView style={{ flexDirection: splitFeed || splitAccount ? 'row' : 'column', alignItems: 'flex-start', gap: columnGap }}>
              <NView width={contentWidth} style={{ width: contentWidth, minWidth: 0, flexShrink: 0, gap: 16 }}>
                {error && (
                  <Panel>
                    <Label width={panelFieldWidth} color={palette.danger}>
                      {error}
                    </Label>
                  </Panel>
                )}
                {body}
              </NView>
              {splitFeed && (
                <NView width={railWidth} style={{ width: railWidth, flexShrink: 0, gap: 16 }}>
                  {featuredCommunity && (
                    <Panel style={{ gap: 12 }}>
                      <NView style={{ ...styles.between, gap: 8 }}>
                        <Label size={17} tracking={-0.3} bold>
                          Explore communities
                        </Label>
                        <IconButton label="Browse communities" icon={ArrowUpRightIcon} onPress={() => changeTab('Community')} />
                      </NView>
                      <NPress
                        accessibilityLabel={featuredCommunity.name}
                        onPress={() => openCommunity(featuredCommunity)}
                        style={{ gap: 8, paddingBottom: 4 }}
                      >
                        {featuredCommunity.image && (
                          <NImage
                            source={{ uri: imageUrl(featuredCommunity.image) }}
                            contentFit="cover"
                            style={{ width: native ? railWidth - 34 : '100%', height: 132, borderRadius: 8, backgroundColor: palette.bg }}
                          />
                        )}
                        <Label size={16} bold>
                          {featuredCommunity.name}
                        </Label>
                        <Label color={palette.muted} size={13} lines={3}>
                          {featuredCommunity.description}
                        </Label>
                      </NPress>
                      {communities
                        .filter((item) => item.id !== featuredCommunity.id)
                        .slice(0, 2)
                        .map((item) => (
                          <NPress
                            key={item.id}
                            accessibilityLabel={item.name}
                            onPress={() => openCommunity(item)}
                            style={{ ...styles.row, ...styles.divider, gap: 12, paddingTop: 12 }}
                          >
                            {item.image ? (
                              <NImage source={{ uri: imageUrl(item.image) }} contentFit="cover" style={{ width: 40, height: 40, borderRadius: 6 }} />
                            ) : (
                              <Avatar name={item.name} id={item.id} size={40} />
                            )}
                            <NView style={{ ...styles.fill, gap: 2 }}>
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
                    </Panel>
                  )}
                  <NPress
                    accessibilityLabel="View account"
                    onPress={() => changeTab('Account')}
                    style={[styles.card, { ...styles.row, padding: 16, gap: 12 }]}
                  >
                    <Avatar name={self.name} id={self.id} size={40} />
                    <NView style={{ ...styles.fill, gap: 2 }}>
                      <Label bold lines={1}>
                        {self.name}
                      </Label>
                      <Label color={palette.muted} size={12} lines={1}>
                        @{self.id}
                      </Label>
                    </NView>
                    <ChevronRightIcon size={17} color={palette.muted} />
                  </NPress>
                </NView>
              )}
              {splitAccount && (
                <NView width={railWidth} style={{ width: railWidth, flexShrink: 0 }}>
                  {profile}
                </NView>
              )}
            </NView>
          </NView>
        </Scroll>
      )}
      {chatRoom &&
        !desktopChats &&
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
            width: tabWidth,
            alignSelf: native ? 'flex-start' : 'center',
            marginLeft: native ? (width - tabWidth) / 2 : undefined,
            paddingHorizontal: wide ? 12 : 4,
            paddingTop: 6,
            paddingBottom: 3,
            gap: 4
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
                  height: wide ? 47 : 50,
                  flexDirection: wide ? 'row' : 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: wide ? 8 : 3,
                  borderRadius: 8,
                  backgroundColor: selected ? palette.tint : 'transparent'
                }}
              >
                <NView
                  style={{
                    width: 24,
                    height: 24,
                    position: 'relative',
                    justifyContent: 'center',
                    alignItems: 'center'
                  }}
                >
                  <Icon size={20} color={selected ? palette.accent : palette.muted} />
                  {!!count && (
                    <NView
                      style={{ position: 'absolute', right: -4, top: 0, width: 7, height: 7, borderRadius: 4, backgroundColor: palette.danger }}
                    />
                  )}
                </NView>
                <Label size={wide ? 13 : compact ? 9 : 10} lines={1} bold={selected} color={selected ? palette.accent : palette.muted}>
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

function SharePreview({
  post,
  image,
  native,
  width,
  canCapture
}: {
  post: Post;
  image?: string;
  native: boolean;
  width: number;
  canCapture: boolean;
}) {
  const view = useRef<NViewRef>(null);
  const active = useRef(false);
  const sharingPost = useRef(false);
  const [busy, setBusy] = useState(false);
  const [available, setAvailable] = useState(false);
  const [photoFile, setPhotoFile] = useState<File>();
  const [photoLoading, setPhotoLoading] = useState(Boolean(image));
  const [capturePhoto, setCapturePhoto] = useState(true);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>();
  const attribution = post.authorName + (post.communityName ? ' in ' + post.communityName : '') + ' on Gather';
  const text = [attribution, post.body].filter(Boolean).join('\n\n');
  const copyText = [text, image].filter(Boolean).join('\n\n');
  const captureCard = native && canCapture;
  const innerWidth = Math.max(0, width - 34);

  useEffect(() => {
    active.current = true;
    let mounted = true;
    const controller = new AbortController();
    void sharing
      .isAvailable()
      .then(async (supported) => {
        if (!mounted) return;
        setAvailable(supported);
        if (native || !supported || !image) return;
        const response = await fetch(image, { signal: controller.signal });
        if (!response.ok) return;
        const photo = await response.blob();
        if (mounted && photo.type.startsWith('image/')) setPhotoFile(new File([photo], 'gather-photo.jpg', { type: photo.type }));
      })
      .catch(() => {});
    return () => {
      active.current = false;
      mounted = false;
      controller.abort();
    };
  }, [image, native]);

  async function share() {
    if (sharingPost.current) return;
    sharingPost.current = true;
    setBusy(true);
    setFeedback(undefined);
    try {
      if (captureCard && capturePhoto && view.current) {
        const target = view.current;
        await sharePostImage(target, text, () => active.current && view.current === target);
      } else if (native) {
        await sharing.share({
          title: 'Share Gather post',
          text,
          ...(image ? { uri: image, mimeType: 'image/jpeg', fileName: 'gather-photo.jpg' } : {})
        });
      } else {
        const file = photoFile && navigator.canShare?.({ files: [photoFile] }) ? photoFile : undefined;
        await sharing.share({ title: 'Share Gather post', text, ...(file ? { file } : { url: image }) });
      }
    } catch {
      if (active.current) setFeedback({ text: 'Couldn’t share this post. You can copy it instead.', error: true });
    } finally {
      sharingPost.current = false;
      if (active.current) setBusy(false);
    }
  }

  async function copy() {
    try {
      await clipboard.setString(copyText);
      if (active.current) setFeedback({ text: 'Post copied' });
    } catch {
      if (active.current) setFeedback({ text: 'Couldn’t copy this post.', error: true });
    }
  }

  return (
    <NView style={{ gap: 16 }}>
      <NView
        ref={native ? view : undefined}
        width={native ? width : undefined}
        style={[styles.card, styles.box, { width: native ? width : undefined }]}
      >
        <NView style={{ ...styles.between, gap: 12 }}>
          <NView style={{ ...styles.row, ...styles.fill, gap: 10 }}>
            <Avatar name={post.authorName} id={post.authorId} size={40} />
            <NView style={{ ...styles.fill, gap: 2 }}>
              <Label bold lines={1}>
                {post.authorName}
              </Label>
              {post.communityName && (
                <Label size={12} color={palette.muted} lines={1}>
                  {post.communityName}
                </Label>
              )}
            </NView>
          </NView>
          <Label size={13} color={palette.accent} bold>
            Gather
          </Label>
        </NView>
        {!!post.body && (
          <NView style={captureCard ? { maxHeight: 64, overflow: 'hidden' } : undefined}>
            <Label size={15} lines={captureCard ? 3 : undefined}>
              {post.body}
            </Label>
          </NView>
        )}
        {image && (
          <NImage
            source={{ uri: image }}
            alt={'Photo shared by ' + post.authorName}
            contentFit="contain"
            onLoad={() => setPhotoLoading(false)}
            onError={() => {
              setCapturePhoto(false);
              setPhotoLoading(false);
            }}
            style={{
              width: native ? innerWidth : '100%',
              height: captureCard ? 156 : Math.min(300, Math.round(width * 0.55)),
              borderRadius: 8,
              backgroundColor: palette.bg
            }}
          />
        )}
      </NView>
      <NView style={{ ...styles.row, gap: 8, flexWrap: 'wrap' }}>
        {available && (
          <Button
            label={busy ? 'Sharing…' : 'Share post'}
            icon={<Share2Icon size={17} color="#FFF" />}
            primary
            disabled={busy || (captureCard && photoLoading)}
            onPress={() => void share()}
          />
        )}
        <Button label="Copy post" primary={!available} onPress={() => void copy()} />
      </NView>
      {feedback && (
        <NView accessibilityLiveRegion="polite" role="status">
          <Label color={feedback.error ? palette.danger : palette.accent}>{feedback.text}</Label>
        </NView>
      )}
    </NView>
  );
}

function Person({ person, divided, selected, onPress }: { person: Account; divided: boolean; selected: boolean; onPress: () => void }) {
  return (
    <NPress
      accessibilityRole="checkbox"
      accessibilityLabel={person.name}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[{ ...styles.row, gap: 12, padding: 12, backgroundColor: selected ? palette.tint : palette.card }, divided && styles.divider]}
    >
      <Avatar name={person.name} id={person.id} size={38} />
      <NView style={{ flex: 1 }}>
        <Label bold>{person.name}</Label>
        <Label size={12} color={palette.muted}>
          @{person.id}
        </Label>
      </NView>
      <NView
        style={{
          width: 24,
          height: 24,
          padding: 3,
          borderWidth: 1,
          borderStyle: 'solid',
          borderColor: selected ? palette.accent : palette.line,
          borderRadius: 6,
          backgroundColor: selected ? palette.accent : palette.card
        }}
      >
        {selected && <CheckIcon size={16} color={palette.card} />}
      </NView>
    </NPress>
  );
}
