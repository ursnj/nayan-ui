import { expect, test } from 'bun:test';
import { searchDocs } from './search';

test.each([
  ['How can I show a fallback when a remote image fails?', 'component-image'],
  ['How do I display a large scrolling list efficiently?', 'component-list'],
  ['How do I collect a single line of text from the user?', 'component-input'],
  ['How do I render my game world inside a React Native screen?', 'component-game-view'],
  ['How do I add an explosion and smoke when an entity is destroyed?', 'guide-particles--particle-presets'],
  ['How can I let users draw on a canvas and export the result?', 'component-drawing-canvas'],
  ['Which component supports pull to refresh on an Android feed?', 'component-refresh-control'],
  ['What can I use to save local settings?', 'module-storage'],
  ['How do I generate procedural 3D assets with Sculta?', 'module-modeling'],
  ['How do I show a toast notification after a successful save?', 'component-toast'],
  ['How do I hide system bars on Android?', 'component-use-system-bars'],
  ['Handle a player jumping on spacebar', 'guide-input-picking--browser-keyboard'],
  ['Where can I make an iOS app vibrate when a button is pressed?', 'module-haptics'],
  ['Announce a loading spinner to assistive technology', 'component-loading'],
  ['What is the correct way to navigate to the next field on enter?', 'component-keyboard']
])('search resolves the coding intent for %s', (query, expected) => {
  expect(searchDocs(query, 5)[0]?.id).toBe(expected);
});

test('exact lookups favor component documentation and respect platform filters', () => {
  expect(searchDocs('GameView', 1)[0]?.id).toBe('component-game-view');
  expect(searchDocs('useNSystemBars', 5, 'component', 'web')).toEqual([]);
  expect(searchDocs('useNSystemBars', 5, 'component', 'ios')[0]?.id).toBe('component-use-system-bars');
  expect(searchDocs('Browser keyboard input', 5, 'guide', 'android')).toEqual([]);
  expect(searchDocs('quuxflork xyzzyp', 5)).toEqual([]);
});

test('search cites relevant local prose and drops incidental backend terminology', () => {
  expect(searchDocs('How can I show a fallback when a remote image fails?', 1)[0]).toMatchObject({
    id: 'component-image',
    evidence: expect.stringMatching(/image/i)
  });
  expect(searchDocs('Deploy kubernetes nginx native hosting server across 3 regions', 5)).toEqual([]);
  expect(searchDocs('postgresql golang typescript clickhouse component', 5)).toEqual([]);
  expect(searchDocs('How do I use PostgreSQL CREATE TABLE concurrency locking safely?', 5)).toEqual([]);
});

test.each([
  ['How do I persist a React state value through app restarts?', 'module-storage', /useStorage/],
  ['How do I repeat a looping sound during gameplay?', 'guide-audio-haptics--voices', /loop: true/],
  ['How do I make a sprite face the camera?', 'guide-particles--burst', /"puff".*camera-facing sprite/]
])('search returns implementation evidence for %s', (query, id, evidence) => {
  expect(searchDocs(query, 1)[0]).toMatchObject({ id, evidence: expect.stringMatching(evidence) });
});

test('task queries favor explanatory docs while named exports remain discoverable', () => {
  expect(searchDocs('audio looping playback', 1)[0]?.kind).toBe('guide');
  expect(searchDocs('AudioPlaybackStatus', 1)[0]?.id).toBe('api-AudioPlaybackStatus');
  expect(searchDocs('audio looping playback', 1, 'api')[0]?.kind).toBe('api');
});

test.each([
  ['A bottom panel that slides up to show actions', 'component-sheet'],
  ['How do I restrict a file chooser to PDF and let people pick more than one?', 'module-document-picker'],
  ['How do I get a notification when the device goes offline?', 'module-network'],
  ['How can I check what a downward ray hits under the player?', 'guide-physics-collisions--raycast'],
  ['How can I move several objects each frame in one engine call?', 'guide-cache-performance--transform-batches'],
  ['How do I choose the thickness and color of the paintbrush?', 'guide-drawing--brushes-and-tools']
])('search identifies the feature for %s', (query, id) => {
  expect(searchDocs(query, 1)[0]?.id).toBe(id);
});

test('unrelated product questions need more than incidental SDK vocabulary', () => {
  expect(searchDocs('How do I set a custom domain in Vercel?', 5)).toEqual([]);
  expect(searchDocs('How can I deploy a Next.js app to Vercel?', 5, undefined, 'web')).toEqual([]);
  expect(searchDocs('How do I filter uploaded documents in an Elasticsearch index?', 5)).toEqual([]);
  expect(searchDocs('How do I set a background color in Microsoft PowerPoint?', 5)).toEqual([]);
  expect(searchDocs('How do I record audio with an OBS plugin?', 5)).toEqual([]);
  expect(searchDocs('How do I run Maven offline to build a Kotlin project?', 5, undefined, 'android')).toEqual([]);
  expect(searchDocs('how do i run maven offline to build a kotlin project?', 5, undefined, 'android')).toEqual([]);
  expect(searchDocs('How do I crop a photo from the library on Android?', 1)[0]?.id).toBe('module-image-picker');
});

test.each([
  ['Notify me if internet connectivity is lost on Android', 'android'],
  ['Get notified when a Wi-Fi connection drops', 'web']
] as const)('search finds the network subscription for %s', (query, platform) => {
  expect(searchDocs(query, 1, undefined, platform)[0]).toMatchObject({
    id: 'module-network',
    evidence: expect.stringContaining('network.subscribe()')
  });
});

test.each([
  ['How do I take a photo with the phone camera?', 'module-camera', /camera\.takePhoto/],
  ['How do I ask users to rate my app?', 'module-review', /app store review prompt/],
  ['How do I hide the status bar?', 'component-use-system-bars', /statusBarHidden/],
  ['How do I switch the language of spoken text?', 'module-tts', /speech\.speak/]
])('search finds the documented iOS feature for %s', (query, id, evidence) => {
  expect(searchDocs(query, 1, undefined, 'ios')[0]).toMatchObject({ id, evidence: expect.stringMatching(evidence) });
});

test('task searches respect runtime platform availability', () => {
  expect(searchDocs('How do I ask users to rate my app?', 5, undefined, 'web')).toEqual([]);
  expect(searchDocs('How do I hide the status bar?', 5, undefined, 'web')).toEqual([]);
});

test.each([
  ['How do I put a tooltip on a button?', 'web', 'component-tooltip'],
  ['How do I save the current drawing as an image?', 'web', 'guide-drawing--export-svg-and-png'],
  ['How do I detect if my app is running on an Android emulator?', 'android', 'module-device']
] as const)('search resolves %s to the direct usage guide', (query, platform, id) => {
  expect(searchDocs(query, 1, undefined, platform)[0]?.id).toBe(id);
});
