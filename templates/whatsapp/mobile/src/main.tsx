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
import { registerRootComponent } from 'expo';
import { ArrowLeft, CheckCheck, ChevronDown, Clock3, MessageCircle, Plus, Search, Send, X } from 'lucide-react-native';
import { NSafeAreaProvider, useNSafeAreaInsets } from 'nayan-ui/components';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';

const endpoint = process.env.EXPO_PUBLIC_CHAT_SERVER_URL ?? (Platform.OS === 'android' ? 'http://10.0.2.2:4318' : 'http://127.0.0.1:4318');
const accent = '#146d5a';
const muted = '#586a65';

function Avatar({ person, size = 48 }: { person: { initials: string; color: string; ink: string }; size?: number }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: person.color }]}>
      <Text style={{ color: person.ink, fontSize: size * 0.31, fontWeight: '800' }}>{person.initials}</Text>
    </View>
  );
}

function App() {
  const [opened, setOpened] = useState(false);
  const inbox = useInbox(endpoint, opened);
  const form = useIdentityForm(inbox.authenticate);
  const [usernames, setUsernames] = useState('');
  const [groupName, setGroupName] = useState('');
  const [creating, setCreating] = useState(false);
  const insets = useNSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ChatFilter>('all');
  const [panel, setPanel] = useState<'account' | 'new' | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  type Message = (typeof inbox.messages)[number];
  const transcript = useRef<FlatList<Message>>(null);
  const conversation = inbox.conversation;
  const last = inbox.messages.at(-1)?.id;
  const status = connectionLabel[inbox.connection];

  useEffect(() => {
    if (opened && last) transcript.current?.scrollToEnd({ animated: true });
  }, [opened, last]);

  useEffect(() => {
    if (!opened) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpened(false);
      return true;
    });
    return () => subscription.remove();
  }, [opened]);

  function open(thread: Thread) {
    setDraft('');
    setPanel(null);
    setOpened(true);
    inbox.selectRoom(thread.room.id);
  }

  async function send() {
    if (sending || !draft.trim()) return;
    setSending(true);
    if (await inbox.send(draft)) setDraft('');
    setSending(false);
  }

  const list = filterThreads(inbox.threads, search, filter);

  async function createChat() {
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
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.screen, styles.auth, { paddingTop: insets.top }]}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.authCard}>
          <View style={styles.identity}>
            <View style={styles.brand}>
              <MessageCircle color="white" size={19} />
            </View>
            <Text style={styles.brandName}>Relay Chat</Text>
          </View>
          <Text style={styles.heading}>{form.register ? 'Create account' : 'Sign in'}</Text>
          {form.register && (
            <TextInput
              accessibilityLabel="Display name"
              placeholder="Display name"
              placeholderTextColor={muted}
              maxLength={60}
              value={form.credentials.name}
              onChangeText={(value) => form.change('name', value)}
              style={styles.field}
            />
          )}
          <TextInput
            accessibilityLabel="Username"
            placeholder="Username"
            placeholderTextColor={muted}
            autoCorrect={false}
            autoCapitalize="none"
            autoComplete="username"
            maxLength={32}
            value={form.credentials.username}
            onChangeText={(value) => form.change('username', value)}
            style={styles.field}
          />
          <TextInput
            accessibilityLabel="Password"
            placeholder="Password"
            placeholderTextColor={muted}
            secureTextEntry
            autoCorrect={false}
            autoCapitalize="none"
            autoComplete={form.register ? 'new-password' : 'current-password'}
            maxLength={128}
            value={form.credentials.password}
            onChangeText={(value) => form.change('password', value)}
            style={styles.field}
          />
          {inbox.problem && (
            <Text accessibilityRole="alert" style={styles.error}>
              {inbox.problem}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={form.register ? 'Submit registration' : 'Submit sign in'}
            style={[styles.action, form.busy && styles.disabled]}
            disabled={form.busy}
            onPress={() => void form.submit()}
          >
            <Text style={styles.actionText}>{form.register ? 'Create account' : 'Sign in'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={styles.secondary} onPress={form.toggle}>
            <Text style={styles.secondaryText}>{form.register ? 'Back to sign in' : 'Create an account'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    );
  const profile = avatar(inbox.user.name, inbox.user.id);
  const typing = conversation && inbox.activity?.roomId === conversation.room.id ? memberName(conversation.room, inbox.activity.account) : null;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      {opened && conversation ? (
        <>
          <View style={styles.chatHeader}>
            <Pressable accessibilityLabel="Back to chats" accessibilityRole="button" onPress={() => setOpened(false)} style={styles.icon}>
              <ArrowLeft color={accent} size={23} />
            </Pressable>
            <Avatar person={conversation.display} size={40} />
            <View style={styles.grow}>
              <Text style={styles.chatName}>{conversation.display.name}</Text>
              <Text style={styles.status}>
                {conversation.room.name ? conversation.room.members.length + ' members · ' : ''}
                {typing ? typing + ' is typing…' : status}
              </Text>
            </View>
          </View>
          <FlatList
            ref={transcript}
            style={styles.timeline}
            contentContainerStyle={styles.timelineContent}
            data={inbox.messages}
            keyExtractor={(item) => item.id}
            onLayout={() => transcript.current?.scrollToEnd({ animated: false })}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={styles.empty}>Start the conversation with a message.</Text>}
            renderItem={({ item, index }) => {
              const previous = inbox.messages[index - 1];
              const own = item.sender === inbox.account;
              const newDay = startsDay(item.sentAt, previous?.sentAt);
              return (
                <View>
                  {newDay && <Text style={styles.date}>{dayLabel(item.sentAt)}</Text>}
                  <View style={[styles.bubble, own ? styles.ownBubble : styles.peerBubble]}>
                    {!own && conversation.room.name && <Text style={styles.sender}>{memberName(conversation.room, item.sender)}</Text>}
                    <Text selectable style={styles.body}>
                      {item.body}
                    </Text>
                    <View style={styles.bubbleMeta}>
                      <Text style={styles.time}>{clockTime(item.sentAt)}</Text>
                      {own &&
                        (item.failed ? (
                          <Text style={styles.time}>Failed</Text>
                        ) : item.pending ? (
                          <Clock3 size={13} color={muted} />
                        ) : (
                          <CheckCheck size={15} color={accent} />
                        ))}
                    </View>
                  </View>
                </View>
              );
            }}
          />
          {inbox.problem ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {inbox.problem}
            </Text>
          ) : null}
          <View style={[styles.composer, { paddingBottom: Math.max(10, insets.bottom) }]}>
            <TextInput
              accessibilityLabel="Message"
              testID="message-input"
              multiline
              maxLength={2000}
              value={draft}
              onChangeText={(value) => {
                setDraft(value);
                if (value) inbox.typing();
              }}
              placeholder="Write a message"
              placeholderTextColor={muted}
              style={styles.input}
            />
            <Pressable
              accessibilityLabel="Send message"
              accessibilityRole="button"
              disabled={!draft.trim() || sending || !inbox.ready}
              style={[styles.send, (!draft.trim() || !inbox.ready) && styles.disabled]}
              onPress={() => void send()}
            >
              <Send color="white" size={20} />
            </Pressable>
          </View>
        </>
      ) : (
        <>
          <View style={styles.inboxHeader}>
            <View style={styles.brand}>
              <MessageCircle color="white" size={18} fill="#23967a" />
            </View>
            <Text style={styles.brandName}>Relay Chat</Text>
            <View style={styles.grow} />
            <Pressable accessibilityLabel="Account" accessibilityRole="button" onPress={() => setPanel('account')} style={styles.account}>
              <Avatar person={profile} size={30} />
              <ChevronDown color={muted} size={15} />
            </Pressable>
          </View>
          <View style={styles.inboxHeading}>
            <View style={styles.grow}>
              <Text style={styles.heading}>Chats</Text>
              <Text style={styles.status}>{status}</Text>
            </View>
            <Pressable accessibilityLabel="New message" accessibilityRole="button" onPress={() => setPanel('new')} style={styles.send}>
              <Plus color="white" size={23} />
            </Pressable>
          </View>
          <View style={styles.search}>
            <Search color={muted} size={19} />
            <TextInput
              accessibilityLabel="Search chats"
              placeholder="Search chats"
              placeholderTextColor={muted}
              autoCorrect={false}
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
          </View>
          <View style={styles.filters}>
            {chatFilters.map((option) => (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                accessibilityState={{ selected: filter === option.id }}
                onPress={() => setFilter(option.id)}
                style={[styles.pill, filter === option.id && styles.pillActive]}
              >
                <Text style={[styles.pillText, filter === option.id && styles.pillTextActive]}>{option.label}</Text>
              </Pressable>
            ))}
          </View>
          {inbox.problem ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {inbox.problem}
            </Text>
          ) : null}
          <FlatList
            data={list}
            keyExtractor={(item) => item.room.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: insets.bottom }}
            ListEmptyComponent={
              <Text style={styles.empty}>
                {inbox.ready ? (inbox.threads.length ? 'No matching chats.' : 'Start a chat with a username.') : 'Loading chats…'}
              </Text>
            }
            renderItem={({ item }) => (
              <Pressable accessibilityRole="button" style={styles.thread} onPress={() => open(item)}>
                <Avatar person={item.display} />
                <View style={styles.threadText}>
                  <Text numberOfLines={1} style={styles.threadTitle}>
                    {item.display.name}
                  </Text>
                  <Text numberOfLines={1} style={styles.preview}>
                    {threadPreview(item, inbox.account)}
                  </Text>
                </View>
                <View style={styles.threadMeta}>
                  {item.last && <Text style={styles.time}>{threadTime(item.last.sentAt)}</Text>}
                  {!!item.unread && (
                    <Text accessibilityLabel={item.unread + ' unread'} style={styles.badge}>
                      {item.unread}
                    </Text>
                  )}
                </View>
              </Pressable>
            )}
          />
        </>
      )}
      <Modal visible={panel !== null} transparent animationType="fade" onRequestClose={() => setPanel(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
          <View style={[styles.sheet, { paddingBottom: Math.max(24, insets.bottom) }]} accessibilityViewIsModal>
            <View style={styles.sheetHeader}>
              <Text style={[styles.chatName, styles.grow]}>{panel === 'account' ? 'Your account' : 'New message'}</Text>
              <Pressable accessibilityLabel="Close" accessibilityRole="button" onPress={() => setPanel(null)} style={styles.icon}>
                <X color={muted} size={22} />
              </Pressable>
            </View>
            {panel === 'account' ? (
              <>
                <View style={styles.choice}>
                  <Avatar person={profile} size={38} />
                  <Text style={styles.threadTitle}>{profile.name}</Text>
                  <Text style={styles.status}>@{inbox.account}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  style={styles.secondary}
                  onPress={() => {
                    setPanel(null);
                    setOpened(false);
                    setDraft('');
                    inbox.signOut();
                  }}
                >
                  <Text style={styles.secondaryText}>Sign out</Text>
                </Pressable>
              </>
            ) : (
              <View style={styles.fields}>
                <TextInput
                  accessibilityLabel="Usernames"
                  placeholder="Usernames, separated by commas"
                  placeholderTextColor={muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={500}
                  value={usernames}
                  onChangeText={setUsernames}
                  style={styles.field}
                />
                <TextInput
                  accessibilityLabel="Group name"
                  placeholder="Group name (optional for direct chats)"
                  placeholderTextColor={muted}
                  maxLength={60}
                  value={groupName}
                  onChangeText={setGroupName}
                  style={styles.field}
                />
                {inbox.problem && (
                  <Text accessibilityRole="alert" style={styles.error}>
                    {inbox.problem}
                  </Text>
                )}
                <Pressable
                  accessibilityRole="button"
                  style={[styles.action, (creating || !usernames.trim()) && styles.disabled]}
                  disabled={creating || !usernames.trim()}
                  onPress={() => void createChat()}
                >
                  <Text style={styles.actionText}>Start chat</Text>
                </Pressable>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fafbf8' },
  grow: { flex: 1 },
  auth: { justifyContent: 'center', backgroundColor: '#edf3ed', paddingHorizontal: 23, paddingBottom: 15 },
  authCard: { backgroundColor: '#fafbf8', padding: 22, borderRadius: 23, gap: 11 },
  identity: { flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 6 },
  fields: { gap: 11 },
  field: { color: '#17352e', backgroundColor: '#edf2ee', paddingHorizontal: 13, minHeight: 49, borderRadius: 12, fontSize: 16 },
  action: { alignItems: 'center', justifyContent: 'center', minHeight: 46, borderRadius: 12, backgroundColor: accent },
  actionText: { color: 'white', fontSize: 15, fontWeight: '700' },
  secondary: { alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 12, backgroundColor: '#e4f2e9' },
  secondaryText: { color: accent, fontSize: 15, fontWeight: '700' },
  inboxHeader: { minHeight: 63, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 10 },
  brand: { width: 32, height: 32, backgroundColor: accent, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  brandName: { fontWeight: '800', color: '#17352e', fontSize: 18, letterSpacing: -0.4 },
  account: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44 },
  inboxHeading: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 22, marginTop: 15, marginBottom: 21 },
  heading: { color: '#17352e', fontSize: 41, fontWeight: '800', letterSpacing: -2, marginBottom: 4 },
  status: { color: muted, fontSize: 13 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 22,
    backgroundColor: '#edf2ee',
    minHeight: 49,
    borderRadius: 14,
    paddingHorizontal: 14
  },
  searchInput: { flex: 1, minHeight: 47, fontSize: 16, color: '#17352e' },
  filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 22, paddingTop: 14, paddingBottom: 12 },
  pill: { borderRadius: 22, paddingHorizontal: 15, minHeight: 38, justifyContent: 'center', borderWidth: 1, borderColor: '#e0e9e4' },
  pillActive: { borderColor: '#cdece0', backgroundColor: '#dff3eb' },
  pillText: { color: muted, fontWeight: '600', fontSize: 13 },
  pillTextActive: { color: accent },
  thread: {
    flexDirection: 'row',
    gap: 13,
    alignItems: 'center',
    minHeight: 77,
    paddingHorizontal: 22,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e1e8e4'
  },
  avatar: { justifyContent: 'center', alignItems: 'center' },
  threadText: { flex: 1, gap: 5 },
  threadTitle: { color: '#19362e', fontWeight: '700', fontSize: 16 },
  preview: { color: muted, fontSize: 14 },
  threadMeta: { alignItems: 'flex-end', gap: 6 },
  time: { color: muted, fontSize: 11 },
  badge: {
    color: 'white',
    backgroundColor: accent,
    borderRadius: 12,
    minWidth: 20,
    paddingVertical: 3,
    paddingHorizontal: 5,
    textAlign: 'center',
    overflow: 'hidden',
    fontSize: 11,
    fontWeight: '700'
  },
  chatHeader: { minHeight: 65, backgroundColor: '#fafbf8', paddingHorizontal: 12, gap: 9, flexDirection: 'row', alignItems: 'center' },
  chatName: { color: '#17352e', fontSize: 19, fontWeight: '800' },
  icon: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  timeline: { flex: 1, backgroundColor: '#eaf1eb' },
  timelineContent: { flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: 15, paddingVertical: 14 },
  date: {
    alignSelf: 'center',
    backgroundColor: '#f7faf6',
    color: muted,
    overflow: 'hidden',
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 11,
    paddingVertical: 5,
    marginVertical: 12
  },
  bubble: { maxWidth: '85%', borderRadius: 17, marginBottom: 9, paddingHorizontal: 13, paddingVertical: 9, borderWidth: 1, borderColor: '#dce8e0' },
  ownBubble: { alignSelf: 'flex-end', backgroundColor: '#d6f1e5', borderBottomRightRadius: 5 },
  peerBubble: { alignSelf: 'flex-start', backgroundColor: '#fff', borderBottomLeftRadius: 5 },
  sender: { fontWeight: '700', color: accent, marginBottom: 4 },
  body: { color: '#1b362f', fontSize: 16, lineHeight: 22 },
  bubbleMeta: { flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', marginTop: 5, gap: 4 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingTop: 9,
    paddingHorizontal: 13,
    borderTopColor: '#dbe7df',
    borderTopWidth: StyleSheet.hairlineWidth
  },
  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 112,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 11,
    borderRadius: 17,
    backgroundColor: '#edf2ee',
    fontSize: 16,
    color: '#17352e'
  },
  send: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: accent },
  disabled: { opacity: 0.55 },
  empty: { textAlign: 'center', padding: 23, color: muted, fontSize: 14 },
  error: { color: '#883929', padding: 10, textAlign: 'center' },
  overlay: { flex: 1, backgroundColor: '#0e282b60', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fafbf8', padding: 19, borderTopLeftRadius: 25, borderTopRightRadius: 25 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }
});

function Root() {
  return (
    <NSafeAreaProvider>
      <App />
    </NSafeAreaProvider>
  );
}

registerRootComponent(Root);
