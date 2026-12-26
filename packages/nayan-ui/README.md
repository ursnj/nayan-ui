# nayan-ui

[![npm](https://img.shields.io/npm/v/nayan-ui?label=npm)](https://www.npmjs.com/package/nayan-ui) [![license](https://img.shields.io/npm/l/nayan-ui)](#license)

Nayan UI is a Rust and wgpu engine for React and React Native. It includes app
components, 3D games, 2D drawing, Markdown and platform services. Apps can import
individual modules and select the features compiled into a native build.

[Components](https://www.nayanui.com/react) · [Modules](https://www.nayanui.com/modules) · [Game engine](https://www.nayanui.com/game-engine) · [Playable games](https://www.nayanui.com/games)

## Install

```sh
bun add nayan-ui
# or
npm install nayan-ui
```

Install a published preview with `nayan-ui@beta` or an exact version. The component
renderer uses React 19.3 and the optional `react-reconciler` dependency declared by
this package. Keep optional dependencies enabled for apps that render engine
component surfaces. Install `lightningcss` when using CSS lowering in `nayan-ui/styles`.

| Platform | Setup                                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------------------- |
| iOS      | Use a native development or store build. Rendering uses Metal.                                                |
| Android  | Use a native development or store build with `minSdkVersion` 26 or later. Rendering uses Vulkan or OpenGL ES. |
| Web      | Serve the packaged WASM over HTTPS or localhost. Rendering uses WebGPU or WebGL2.                             |

Expo apps can run `bunx expo run:ios`, `bunx expo run:android` or build with EAS.
Engine screens require a native build, including during development. Add `glb`
and `gltf` to Metro's asset extensions if your app bundles those models. Bare
iOS apps run `pod install` after dependency changes.

### Create a starter project

```sh
npx nayan-ui new my-app
cd my-app
bun install --frozen-lockfile
bun run web
```

The starter includes Vite, Expo and shared app code. Run `bun run ios` or
`bun run android` with the platform SDK installed. Set your app's bundle identifier
and Android package in `mobile/app.json` before distribution. The generated
workspace pins its own SDK version.

[Blank starter](https://github.com/ursnj/nayan-ui/tree/main/templates/blank) · [Installation guide](https://www.nayanui.com/game-engine/installation)

### Use Nayan UI with an AI coding agent

The `nayan-ui/mcp` entry point gives an MCP client local access to documentation
from the same Nayan UI version installed in your project. It runs over stdio
with Node.js 20 or later and works offline once the package is installed.

From your project root, run `npx nayan-ui mcp`. Configure your MCP client to
use the same working directory so it finds your installed copy. The `--no`
flag below prevents npm from installing a copy when the dependency is missing.

```json
{
  "mcpServers": {
    "nayan-ui": {
      "command": "npx",
      "args": ["--no", "nayan-ui", "mcp"]
    }
  }
}
```

The CLI command is `nayan-ui mcp`. Use the module directly in a Node.js launcher
by importing `startMcp` from `nayan-ui/mcp` and calling it once.

Ask the agent “How can I show a fallback when a remote image fails?” or
“Show me how to use `NList` on iOS.” The tools include the package version and
documentation links where applicable.

| Tool | Use it for |
| --- | --- |
| `search_nayan_ui_docs` | Find entries by question, task, symbol, or import path. Relevant results can include a short excerpt. |
| `get_nayan_ui_api` | Check exact TypeScript signatures and public imports for symbols, methods, and props, such as `World.setView`, `effects.fire`, or `NInput.onChange`. Use the platform filter for the app you are building. |
| `list_components` | Browse public names and imports, with optional platform and search filters. |
| `get_component_docs` | Get imports, props, guidance, and available examples for up to three components. |
| `get_component_source_code` | Inspect the bundled TypeScript implementation for a component and platform. |
| `get_theme_variables` | Read the renderer’s default light and dark semantic colors. |
| `get_docs` | Read a guide by path or anchor, such as `/game-engine/installation`. |
| `get_nayan_ui_doc` | Read a single catalog entry by the ID returned by search. |

The API tool reports which platforms export the TypeScript declaration. An
`unavailableOn` field identifies platforms where the documentation marks the runtime
feature as unsupported. Exact lookups accept hyphenated props such as
`NPress.aria-pressed` or `NPress["aria-pressed"]`. When a lookup misses, the
`misses` field explains the cause and suggests how to retry.

The tools read the bundled catalog. Set `NAYAN_MCP_LOG=1` to write tool names
and outcomes to stderr. The npm package includes the MCP bundle's dependency
inventory and license notices.

When working from a checkout, build the local module with
`bun run --cwd packages/nayan-ui mcp:build` before connecting a client.

### Procedural 3D modeling with Sculta

The native CLI and MCP server are built from Sculta's Rust source. With Rust
and Cargo installed, build them once for the pinned revision, then generate
meshes, previews and geometry reports from Sculta scripts.

```sh
npx nayan-ui model build
npx nayan-ui model eval --scene --out plate.glb --render plate.png <<'EOF'
plate = box(4, 2, 0.35) | cut(cyl(0.16, 1), at=[(-1.4,-0.65,0), (-1.4,0.65,0), (1.4,-0.65,0), (1.4,0.65,0)])
EOF
npx nayan-ui model spec
```

`nayan-ui model` forwards arguments to the native executable. The same build
installs the MCP server. Use `NAYAN_MODELING_HOME` to choose where Nayan stores
the executables. See the [Sculta CLI reference](https://github.com/wrong-nebula/sculta/blob/main/docs/reference/cli.md).

For procedural assets in the app, enable the optional `modeling` Cargo feature.
Add `modeling` to the Nayan Expo plugin's feature list and rebuild Android or
iOS. In a Nayan UI checkout, use the same web build as other engine features.
Include any additional features your app needs in the list.

```sh
NAYAN_ENGINE_FEATURES=games,modeling bun run engine:build:web
```

`createModel` runs the recipe in the Nayan Rust engine and returns a renderable
mesh. The recipe can select a named part or the entire scene. Keep the returned
model to reuse it across entities. The engine generates the mesh in memory, so
the app can ship a script and parameters without bundling model files.
The engine also saves render-ready static meshes in its asset cache. Native
builds use app-private storage, and the browser uses IndexedDB when available.
The recipe, its options and the engine revision determine the cache key. A
missing or invalid record is rebuilt on demand.

Build models during asset loading, then hand the registered models to scene
setup. Sculta scripts use Z up. The resulting Nayan model uses Y up.

```ts
import { createModel } from 'nayan-ui/modeling';

const plate = await createModel('plate = box(4, 2, 0.35) | cut(cyl(0.4, 1))', { part: 'plate' });
world.spawn({ mesh: plate, physics: 'fixed' });
```

To give an agent a persistent modeling scene, add a second MCP server with
Sculta's `eval`, `inspect`, `tx`, and `export` tools.

```json
{
  "mcpServers": {
    "nayan-ui-modeling": {
      "command": "npx",
      "args": ["--no", "nayan-ui", "mcp", "--modeling", "--root", "/path/to/project"]
    }
  }
}
```

The modeling server uses the current directory as its default file-access root.
Pass explicit roots with `--root` or `SCULTA_MCP_ROOT` for a project in a
different directory. `nayan-ui mcp` serves the Nayan documentation catalog.

To upgrade Sculta, update the Git revision for both `sculta-core` and
`sculta-lang` in `native/core/Cargo.toml`, then refresh the Cargo lockfile with
`cargo update --manifest-path native/core/Cargo.toml -p sculta-core -p sculta-lang`
from `packages/nayan-ui`. Rebuild the native tools and any app engine that uses
the feature. The CLI builder reads the same locked source revision as the app
engine. Sculta is separately licensed under
[GPL-3.0-or-later](https://github.com/wrong-nebula/sculta/blob/main/LICENSE).

## Quick start

### App UI

```tsx
import { NButton, NCard, NText, NTheme } from 'nayan-ui/components';

export function Welcome() {
  return (
    <NTheme defaultTheme="system" surface={{ style: { height: 360 } }}>
      <NCard className="m-4 gap-3 p-4">
        <NText className="text-xl font-semibold">Welcome</NText>
        <NButton onPress={() => console.log('Started')}>Start</NButton>
      </NCard>
    </NTheme>
  );
}
```

Use a root `NTheme surface={false}` around a host navigator and a bounded
`NTheme` surface for each engine-rendered screen. Register app contexts through
the root theme's `contexts` prop. In Expo, set the engine plugin option
`systemTheme: true` to apply the root palette to native windows and restore it
at startup.

`NList` supports fixed and measured rows, grids and buffered virtualization. Use
stable item keys and keep row state in your app data when it must survive
scrolling out of view. `recycleItems` reuses mounted rows across items. Use
`getItemType` to give different layouts separate pools, and reset item-specific
state when a row receives a different item. Give interactive controls item-specific
IDs and pass an item-specific `recyclingKey` to images in recycled rows.
`adaptiveRender` temporarily skips decorative shadows inside fixed-size rows
during fast native scrolling. Shadows return when scrolling slows.

[React components](https://www.nayanui.com/react) · [React Native components](https://www.nayanui.com/react-native)

### 3D game

```tsx
import { GameView, useWorld } from 'nayan-ui/games';

export function BouncingBall() {
  const world = useWorld(100, (world) => {
    world.spawn({ mesh: 'plane', scale: [20, 1, 20], physics: 'fixed' });
    world.spawn({ mesh: 'sphere', position: [0, 5, 0], physics: { type: 'dynamic', bounce: 0.6 } });
  });
  if (!world) return null;

  return <GameView source={world} camera={{ eye: [0, 4, 8], target: [0, 0, 0], fov: 1 }} style={{ width: '100%', height: 480 }} />;
}
```

`useWorld` initializes and disposes the world. Await `warmUpEngine()` before using
imperative browser game APIs. Put per-frame gameplay in `GameView.onUpdate` and
reuse meshes across runs. `onStats` reports update, frame handoff and rendering
times, along with the graphics backend and quality level.

[First game tutorial](https://www.nayanui.com/game-engine/first-game) · [Drawing guide](https://www.nayanui.com/game-engine/drawing) · [Performance guide](https://www.nayanui.com/game-engine/cache-performance)

### Game particle effects

Call a preset when a game event happens. Each call is synchronous. Rust moves, fades
and removes the particles as the world advances.

```ts
import { effects, type Vec3, type World } from 'nayan-ui/games';

export function celebrate(world: World, position: Vec3, sky: Vec3) {
  effects.confetti(world, { position, gravity: -6 });
  effects.fireworks(world, { position: sky });
}

export function showFlare(world: World, position: Vec3) {
  return effects.fire(world, { position, count: 16, smoke: false });
}
```

| Call                                     | Effect                                                          |
| ---------------------------------------- | --------------------------------------------------------------- |
| `effects.fire(world, { position })`      | A short burst of flames, embers and optional smoke.             |
| `effects.explosion(world, { position })` | A bomb blast with a flash, fireball, smoke and optional debris. |
| `effects.confetti(world, { position })`  | Tumbling paper and glints for wins and level-ups.               |
| `effects.fireworks(world, { position })` | Multicolored stars spreading from a point in the sky.           |
| `effects.smoke(world, { position })`     | Soft puffs that rise, expand and thin out.                      |
| `effects.steam(world, { position })`     | A narrow jet of pale vapor.                                     |
| `effects.bubbles(world, { position })`   | Translucent spheres that rise and fade.                         |
| `effects.snow(world, { position })`      | A short flurry of drifting flakes.                              |
| `effects.magic(world, { position })`     | Spreading luminous motes for spells and teleports.              |
| `effects.heal(world, { position })`      | Rising green motes for healing and buffs.                       |
| `world.burst({ position })`              | Custom particles with your own mesh, colors and motion.         |

`fire`, `smoke`, `steam`, `bubbles`, `snow`, `fireworks`, `magic` and `heal` accept
colors, size, speed, count, lifetime, gravity, direction and spread through
`ParticleEffectOptions`. `FireOptions` also controls smoke. These eight presets
and `world.burst` return the number of particles spawned. Each particle uses one
world slot, so the return value can be lower than the requested count.

[Particle effects guide](https://www.nayanui.com/game-engine/particles)

## UI and runtime modules

Each section shows an import from the package's public API. The quick starts above cover
[components](#app-ui) and [games](#3d-game).

### Icons

Render named icons inside an engine component surface.

```tsx
import { SparklesIcon } from 'nayan-ui/icons';

export function FeaturedIcon() {
  return <SparklesIcon size={20} />;
}
```

[Icon formats and focused imports](https://www.nayanui.com/modules/icons)

### Animations

Animate platform views with shared values, timing, springs and sequences.

```tsx
import { AnimationView, useAnimatedStyle, useSharedValue, withTiming } from 'nayan-ui/animations';
import { NButton } from 'nayan-ui/components';

export function FadeButton() {
  const opacity = useSharedValue(1);
  const style = useAnimatedStyle({ opacity });
  return (
    <AnimationView animatedStyle={style}>
      <NButton
        onPress={() => {
          opacity.value = withTiming(0.4);
        }}
      >
        Fade
      </NButton>
    </AnimationView>
  );
}
```

[Animations guide](https://www.nayanui.com/modules/animations)

### Charts

Render trend, statistical, financial, radial, and 3D charts inside an engine UI surface.
Import `NChart` from `nayan-ui/charts` or `nayan-ui/components`.

```tsx
import { NChart, type NChartConfig, type NChartData } from 'nayan-ui/charts';
import { NTheme } from 'nayan-ui/components';

const data: NChartData<'bar'> = [
  { name: 'Revenue', points: [[1, 12], [2, 18], [3, 24]] }
];
const config: NChartConfig<'bar'> = {
  type: 'bar',
  xLabel: 'Month',
  yLabel: 'Revenue ($ thousands)'
};

export function RevenueChart() {
  return (
    <NTheme defaultTheme="system" surface={{ style: { height: 300 } }}>
      <NChart
        data={data}
        config={config}
        className="rounded-xl border border-border bg-surface p-3"
        accessibilityLabel="Revenue rose from $12,000 in January to $24,000 in March"
      />
    </NTheme>
  );
}
```

Set the chart type in `config.type` to select the data format and available
options. Cartesian series use numeric `[x, y]` points. Specialized charts accept the
data their geometry needs, such as `[x, open, high, low, close]` rows for
candlesticks or an `x` and `y` grid with row-major `z` values for a 3D surface.
Charts follow the active `NTheme` palette and fill the available width when
`width` is unset. Set `height` to fit the surface. Each series can use a
semantic theme token such as `accent` or `success`, or a CSS color.
Use `config.showGrid` and `config.showLegend` to control those features where
the chart supports them. Supply an `accessibilityLabel` that summarizes the data.

[Chart reference](https://www.nayanui.com/charts)

Charts share the existing engine surface. iOS uses Metal. Android uses Vulkan
with an OpenGL ES fallback. The browser runs the chart in WebAssembly and uses
WebGPU or WebGL2. Custom engine builds need the `charts` feature, which includes
`components`. The default build includes both.

### Markdown

Render Markdown in an app and parse its optional JSON front matter. Server builds need access to the packaged WASM asset.

```tsx
import { NMarkdown, parseFrontMatter } from 'nayan-ui/markdown';

export function Article({ source }: { source: string }) {
  const { content } = parseFrontMatter(source);
  return <NMarkdown source={content} />;
}
```

[Markdown guide](https://www.nayanui.com/modules/markdown)

### Styles

Compile utility classes or build a theme stylesheet in Node or Bun.

```ts
import { compileUtilities } from 'nayan-ui/styles';

const { css, unsupported } = compileUtilities(['p-4', 'font-semibold']);
```

[Styles compiler guide](https://www.nayanui.com/modules/styles)

### Drawing

Create a document after engine initialization, pass it to `DrawingCanvas`, and call
`document.dispose()` when the owning screen closes.

```tsx
import { DrawingCanvas, DrawingDocument } from 'nayan-ui/drawing';
import { warmUpEngine } from 'nayan-ui/games';

export async function openDrawing() {
  await warmUpEngine();
  return new DrawingDocument(320, 240);
}

export function Sketch({ document }: { document: DrawingDocument }) {
  return <DrawingCanvas document={document} style={{ height: 240 }} />;
}
```

[Drawing guide](https://www.nayanui.com/modules/drawing)

### Core

Initialize the shared Rust runtime before calling low-level bindings.

```ts
import { prepareCore } from 'nayan-ui/core';

await prepareCore();
```

[Core guide](https://www.nayanui.com/modules/core)

### WebAssembly runtime

Use this entry for low-level access to the WebAssembly loader in a browser build.

```ts
const { default: initialize } = await import('nayan-ui/wasm-runtime');
await initialize();
```

[WebAssembly runtime guide](https://www.nayanui.com/modules/wasm-runtime)

### Compatibility entries

The root import and `nayan-ui/modules` expose the shared API. Use `nayan-ui/web`
to select the browser entry explicitly.

```ts
import { warmUpEngine } from 'nayan-ui/web';

await warmUpEngine();
```

[Browser entry guide](https://www.nayanui.com/modules/web)

### Expo plugin

Select native features in `app.json` and rebuild the app after changing the list.

```json
{
  "expo": {
    "plugins": [["nayan-ui", { "features": ["components", "games", "audio", "storage"] }]]
  }
}
```

Custom profiles compile with Rust on the build host. Keep every feature your app
uses in the list. The SDK ships prebuilt native libraries for the default profile.
Bare hosts set `nayanEngine.features` in `android/gradle.properties` and
`ios/Podfile.properties.json`.

[Expo plugin guide](https://www.nayanui.com/modules/expo-plugin)

## Platform services

### Assets

Read bundled resources or URLs through the engine's asset cache.

```ts
import { assets } from 'nayan-ui/assets';

const bytes = await assets.read('https://example.com/cover.png');
```

[Assets guide](https://www.nayanui.com/modules/assets)

### Files

Store app-private bytes or text. Browser files use IndexedDB.

```ts
import { files } from 'nayan-ui/files';

const notes = await files.openDirectory('notes');
await notes.writeText('draft.txt', 'Remember to save.');
```

[Files guide](https://www.nayanui.com/modules/files)

### Storage

Use a named store for preferences and app data.

```ts
import { createStorage } from 'nayan-ui/storage';

const preferences = createStorage({ id: 'preferences' });
preferences.set('sound', true);
const soundEnabled = preferences.getBoolean('sound') ?? true;
```

[Storage API and React hooks](https://www.nayanui.com/modules/storage)

### SQLite

Run parameterized queries in a local database. Named web databases use OPFS in a secure context.

```ts
import { sqlite } from 'nayan-ui/sqlite';

const db = await sqlite.open();
try {
  await db.run('CREATE TABLE notes (title TEXT NOT NULL)');
  await db.run('INSERT INTO notes (title) VALUES (?)', ['Draft']);
  const notes = await db.query('SELECT title FROM notes');
} finally {
  await db.close();
}
```

[SQLite guide](https://www.nayanui.com/modules/sqlite)

### UUID

Generate UUID v4 identifiers. The browser uses Web Crypto.

```ts
import { prepareUuid, uuid } from 'nayan-ui/uuid';

await prepareUuid();
const id = uuid();
```

[UUID guide](https://www.nayanui.com/modules/uuid)

### Device

Read the current platform and whether it is a physical device, simulator or emulator.

```ts
import { device } from 'nayan-ui/device';

const environment = device.getEnvironment();
```

[Device guide](https://www.nayanui.com/modules/device)

### Network

Observe connectivity with `useOnline` or check an endpoint your app supplies.

```ts
import { checkReachability } from 'nayan-ui/network';

const reachable = await checkReachability({ url: 'https://example.com/health', timeout: 3000 });
```

[Network guide](https://www.nayanui.com/modules/network)

### Permissions

Request access from a user action in the foreground. Configure native permission declarations in the host app.

```ts
import { permissions } from 'nayan-ui/permissions';

export function requestCameraAccess() {
  return permissions.request('camera');
}
```

[Permissions guide](https://www.nayanui.com/modules/permissions)

### Location

Request a foreground fix after granting access. Native watches end in the background.

```ts
import { location } from 'nayan-ui/location';

export function locate(signal: AbortSignal) {
  return location.getCurrentPosition({ signal, timeoutMs: 10_000 });
}
```

[Location guide](https://www.nayanui.com/modules/location)

### Auth

Add `auth` to the native feature list and rebuild. For Google on iOS, set
`googleIosClientId` in the Expo plugin options. On Android, register the package
name and signing certificate with Google. For Apple on iOS, set
`ios.usesAppleSignIn: true`.

```ts
import { auth } from 'nayan-ui/auth';

export async function signInWithGoogle(webClientId: string, verify: (idToken: string) => Promise<void>) {
  const result = await auth.signInWithGoogle({ webClientId });
  if (result.status === 'success') await verify(result.idToken);
}
```

Pass the Google Web application client ID as `webClientId` on both native
platforms. On iOS, call `auth.signInWithApple({ nonce })` with a fresh nonce from
your backend. Dismissed prompts return `{ status: 'cancelled' }`. The backend
verifies provider tokens and the Apple nonce before issuing app credentials.
`auth.isNativeSignInAvailable(provider)` checks the current native build.

For websites, prepare the Google popup with `auth.createGoogleWebSignIn()` when
the login screen mounts. Call `signIn()` directly from the sign-in button and
forward the access token to your backend for verification. Dispose the client
when the screen closes.

```ts
import { auth } from 'nayan-ui/auth';

export async function prepareGoogleLogin(webClientId: string, verify: (accessToken: string) => Promise<void>) {
  const google = await auth.createGoogleWebSignIn({ webClientId });
  return {
    async signIn() {
      const result = await google.signIn();
      if (result.status === 'success') await verify(result.accessToken);
    },
    dispose: google.dispose
  };
}
```

[Google's browser token flow](https://developers.google.com/identity/oauth2/web/guides/use-token-model)

For browser OAuth with an authorization code, `auth.createRequest` creates a transaction and
`auth.readCallback` validates the provider response. The host backend exchanges
the authorization code.

[Auth API and platform setup](https://www.nayanui.com/modules/auth)

### Contacts

Use `contacts` from `nayan-ui/contacts` to read, search and edit contacts. Include
`contacts` in a custom feature profile. Expo hosts set `contactsPermission`.
Bare hosts declare the Android contact permissions and iOS usage description.
Rebuild after changing permission configuration.

```ts
import { contacts } from 'nayan-ui/contacts';

export async function findContacts(search: string) {
  const { read } = await contacts.requestPermissions();
  if (read.status !== 'granted' && read.status !== 'limited') return null;
  return contacts.list({ search, limit: 25 });
}
```

[Contacts API](https://www.nayanui.com/modules/contacts)

### Encrypted storage

Pass an app-managed `encryptionKey` to `createStorage` on iOS and Android.
New encrypted stores default to AES-128. Use `encryptionType: 'AES-256'` to
select AES-256. Keep the key in platform-backed secure storage and supply it
each time you open the store.

```ts
import { createStorage } from 'nayan-ui/storage';

export function openSessionStore(encryptionKey: string) {
  return createStorage({ id: 'session', encryptionKey, encryptionType: 'AES-256' });
}
```

[Storage API](https://www.nayanui.com/modules/storage)

### Audio

Load a sound once and reuse it in the Rust mixer. Call playback from a user gesture on web.

```ts
import { audio } from 'nayan-ui/audio';

export async function makePlayAction(uri: string) {
  const sound = await audio.loadSound(uri);
  return () => audio.play(sound, { volume: 0.6 });
}
```

[Audio guide](https://www.nayanui.com/modules/audio)

### Microphone

Start and finish recording from explicit controls. Set native microphone permissions and
use a secure context in browsers. Release the returned mixer sound after use.

```ts
import { audio } from 'nayan-ui/audio';
import { microphone } from 'nayan-ui/microphone';

export async function startRecording() {
  await microphone.prepare();
  return (await microphone.requestPermission()) && microphone.start({ maxSeconds: 10 });
}

export function finishRecording() {
  const recording = microphone.finish();
  if (!recording) return;
  try {
    return audio.encodeWav(recording.sound);
  } finally {
    audio.release(recording.sound);
  }
}
```

[Microphone guide](https://www.nayanui.com/modules/microphone)

### Text to speech

Use `speech` to speak text with the installed system voices.

```ts
import { speech } from 'nayan-ui/tts';

await speech.speak('Your download is ready.', { language: 'en-US' });
```

[Text to speech guide](https://www.nayanui.com/modules/tts)

### Haptics

Trigger feedback on supported hardware.

```ts
import { haptics } from 'nayan-ui/haptics';

if (haptics.supported) haptics.notify('success');
```

[Haptics guide](https://www.nayanui.com/modules/haptics)

### Camera

Open system photo capture on native or a live preview on web. Native capture uses the
`image-picker` feature. `camera.takePhoto()` returns `null` on cancellation and
rejects if the camera is unavailable or access is denied.

```ts
import { camera } from 'nayan-ui/camera';

export async function photoDimensions() {
  const photo = await camera.takePhoto({ maxDimension: 1024 });
  if (!photo) return null;
  try {
    return { width: photo.width, height: photo.height };
  } finally {
    await camera.release(photo.uri);
  }
}
```

[Camera guide](https://www.nayanui.com/modules/camera)

### Image picker

Use `pickFromLibrary()` to select photos or `launchCamera()` to capture one.
Set `allowsEditing: true` to crop, rotate, flip, apply a filter, or adjust brightness.
The native editor shows crop corners and supports dragging and pinching to frame
the photo. Use `aspect` to set the crop ratio and `maxDimension` to cap the output
size. Release temporary assets after displaying, copying, or uploading them.

```ts
import { imagePicker } from 'nayan-ui/image-picker';

export async function pickAvatar(upload: (uri: string) => Promise<void>) {
  const result = await imagePicker.pickFromLibrary({ allowsEditing: true, aspect: [1, 1] });
  if (result.canceled) return;
  for (const image of result.assets) {
    try {
      await upload(image.uri);
    } finally {
      await imagePicker.release(image.uri);
    }
  }
}
```

[Image picker guide](https://www.nayanui.com/modules/image-picker)

### Document picker

Select a document with a MIME filter. Release app-owned cache copies after use.

```ts
import { documentPicker } from 'nayan-ui/document-picker';

export async function pickPdfName() {
  const result = await documentPicker.getDocumentAsync({ type: 'application/pdf' });
  const pdf = result.canceled ? undefined : result.assets[0];
  if (!pdf) return null;
  try {
    return pdf.name;
  } finally {
    await documentPicker.release(pdf.uri);
  }
}
```

[Document picker guide](https://www.nayanui.com/modules/document-picker)

### Video

Use the platform-backed video player. Codec support varies by platform.

```tsx
import { VideoPlayer } from 'nayan-ui/video';

export function Clip({ uri }: { uri: string }) {
  return <VideoPlayer source={uri} controls contentFit="contain" style={{ height: 240 }} />;
}
```

[Video guide](https://www.nayanui.com/modules/video)

### Screen capture

Capture engine surfaces on native or a user-selected display on web. Start capture
from a user action and release the temporary image after use.

```ts
import { capture } from 'nayan-ui/capture';

export async function saveScreenshot(save: (uri: string) => Promise<void>) {
  if (!(await capture.isAvailable())) return;
  const image = await capture.screen();
  try {
    await save(image.uri);
  } finally {
    await capture.release(image.uri);
  }
}
```

[Screen capture guide](https://www.nayanui.com/modules/capture)

### Sharing

Open the platform share sheet from a user action.

```ts
import { sharing } from 'nayan-ui/sharing';

export async function sharePage(url: string) {
  if (await sharing.isAvailable()) await sharing.share({ title: 'Nayan UI', url });
}
```

[Sharing guide](https://www.nayanui.com/modules/sharing)

### Clipboard

Read or write text or HTML, subject to platform permission and gesture rules.

```tsx
import { clipboard } from 'nayan-ui/clipboard';
import { NButton } from 'nayan-ui/components';

export function CopyButton({ text }: { text: string }) {
  return <NButton onPress={() => clipboard.setString(text)}>Copy text</NButton>;
}
```

[Clipboard guide](https://www.nayanui.com/modules/clipboard)

### Keep awake

The hook holds a screen-awake lease while active and releases it on unmount.

```tsx
import { NText } from 'nayan-ui/components';
import { useKeepAwake } from 'nayan-ui/keep-awake';

export function Timer({ running }: { running: boolean }) {
  useKeepAwake(running);
  return <NText>{running ? 'Timer running' : 'Timer paused'}</NText>;
}
```

[Keep awake guide](https://www.nayanui.com/modules/keep-awake)

### Store review

Request a review prompt on iOS or Android. The store decides whether to show it.

```ts
import { review } from 'nayan-ui/review';

export async function askForReview() {
  if (await review.isAvailable()) await review.requestReview();
}
```

[Store review guide](https://www.nayanui.com/modules/review)

## Development and verification

From the repository root, build the package before running the JavaScript suites.

```sh
bun install --frozen-lockfile --filter nayan-ui
bun run engine:build
bun run engine:typecheck
bun run engine:test
bun run engine:test:integration
bun run engine:core:test
```

The web build needs the Rust WASM target and the `wasm-bindgen-cli` version in
`Cargo.lock`. Run `bun run engine:codegen` after changing the native bridge spec.
Use `bun run engine:core:build` to build native distribution archives with Xcode
and the Android NDK.

[Package build and publishing workflow](https://github.com/ursnj/nayan-ui/actions/workflows/npm-publish.yml)

## Prebuilt games

Play 56 games in your browser, including Island Survival and Chess Masters.
Every game in the private `nayan-games` package shares the same component props.

[Play the games](https://www.nayanui.com/games) · [Package access and licensing](https://www.nayanui.com/games/licensing)

## License

[MIT](./LICENSE)

---

Made with ❤️ by [Niranjan Reddy Devasani](https://github.com/ursnj)
