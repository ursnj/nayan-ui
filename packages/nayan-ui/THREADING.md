# Execution audit

Scope covers all 44 export entries of the published `nayan-ui` package, including the icon
wildcards, and their React Native, browser, and server implementations. The website and its
game demos are consumers of the package.

On iOS and Android, a platform display clock calls Rust to paint component and drawing
surfaces. Game frames are submitted to the existing Rust render thread. The synchronous
native bridge now runs engine commands and simulation on a Rust worker and waits for the
result. JavaScript argument handling, result marshalling, and consumer callbacks run in the
React runtime. Browser rendering uses Rust/WASM on the browser UI thread.

## Components

| Public entry points                                                                                                                                                       | Execution path                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ComponentsRoot`, `NTheme`, `NPage`, `NView`, `NCard`, `NAlert`, `NBadge`, `NDivider`, `NEmptyState`, `NLoading`, `NProgress`, `NSkeleton`, `NSkeletonGroup`, `NConfetti` | React prepares the tree. Rust lays out, animates, and paints the document. The web loading/server path uses browser layout and paint.                                                                                                                   |
| `NActionItem`, `NButton`, `NButtonGroup`, `NCheck`, `NMenuItem`, `NPress`, `NRadio`, `NRadioGroup`, `NSlider`, `NSwitch`, `NToggleButton`                                 | Rust lays out, paints, and handles interactions on the document surface. React dispatches the public event handlers.                                                                                                                                    |
| `NInput`, `NInputOtp`, `NNumberField`, `NSearchField`, `NSelect`, `NTextarea`, `NDatePicker`, `NKeyboard`                                                                 | Rust owns the engine controls and their geometry. Platform input views and browser editors handle text entry, IME, and keyboard integration. React owns prop and event delivery.                                                                        |
| `NAccordion`, `NCarousel`, `NList`, `NRefreshControl`, `NScrollShadow`, `NScrollView`, `NTabs`, `NTabsContent`                                                            | Rust paints the document and handles scrolling/layout. React composes children, including consumer-provided `NList.renderItem` and `keyExtractor`.                                                                                                      |
| `NDrawer`, `NSheet`, `NDialog`, `NConfirm`, `NToast`, `NToastHost`, `NTooltip`                                                                                            | Native drawer motion uses Rust on the UI display clock. Presentations attach to the platform host. Rust owns toast queue policy and widget painting, with a JavaScript timer for toast wake-ups.                                                        |
| `NBlur`, `NImage`, `NPattern`, `NIcon`, `NPathIcon`, all catalog and named icons                                                                                          | Rust paints engine-backed artwork. Platform attachments use native views or the DOM. Asset acquisition and decode readiness can complete asynchronously. Icon names and paths are JavaScript data exports.                                              |
| `NCode`, `NKbd`, `NLink`, `NLinkify`, `NRequired`, `NText`, `NMarkdown`                                                                                                   | Rust paints engine text and parses engine Markdown. Browser/SSR fallbacks preserve semantic HTML. Navigation and consumer handlers cross the React boundary.                                                                                            |
| `NPlatformView`, `NSafeArea`, `NSafeAreaProvider`, `NSafeAreaListener`, theme, drawer, keyboard, and safe-area helpers                                                    | React attaches platform content. The host supplies appearance, insets, and keyboard observations. Rust handles engine policy and layout.                                                                                                                |
| `DrawingCanvas`, `DrawingDocument`, `AnimationView`, `animations`, `VideoPlayer`                                                                                          | Rust owns drawing and its edits. View animation uses the native animation driver or browser animations. Video decodes and presents through the platform player or HTML video. Playback callbacks and sequences use their existing completion contracts. |

## Charts

`NChart` normalizes the existing prop forms and sends one node through the shared component
renderer. All 40 types use the Rust chart implementation. Native document presentation paints
the charts on the UI display clock. The browser presents from WASM.

- Line and area, scatter, bar, and specialized XY types include `line`, `spline`, `step`, `area`, `scatter`, `bar`, `horizontalBar`, `stackedBar`, `percentStackedBar`, `lollipop`, `stackedArea`, `waterfall`, `polar`, `smith`, `bubble`, `band`, `rangeBar`, `quiver`, and `errorBar`.
- Distribution, density, and financial types include `histogram`, `densityHistogram`, `boxPlot`, `violin`, `ecdf`, `dotPlot`, `rug`, `lorenz`, `heatmap`, `densityHeatmap`, and `candlestick`.
- Circular, contour, and 3D types include `pie`, `donut`, `radar`, `gauge`, `contour`, `line3d`, `scatter3d`, `bar3d`, `surface3d`, and `wireframe3d`.

## Modules

| Entrypoints                                                                                         | Execution and completion                                                                                                                                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `assets`                                                                                            | Native file reads use platform I/O. The asset cache and fetch orchestration also use JavaScript. Browser persistent assets use IndexedDB.                                                                                                                                                   |
| `audio`, `microphone`, `haptics`, `tts`                                                             | Audio and microphone streams run on device audio threads. The native worker handles synchronous decode, analysis, export, pitch shift, microphone extraction, and haptics. Speech and microphone permission retain platform completions. Browser audio uses Web Audio and its worklet path. |
| `auth`, `camera`, `contacts`, `document-picker`, `image-picker`, `permissions`, `review`, `sharing` | Platform requests and user interaction complete asynchronously. Auth and app-service preparation run synchronously on the native worker inside the existing bridges. Browser implementations use platform web APIs or return the supported unavailable result.                              |
| `capture`, `clipboard`, `files`, `keep-awake`, `location`                                           | Native host APIs handle capture, clipboard, files, screen state, and location. Capture and user/device operations retain completion callbacks. Web implementations use browser APIs.                                                                                                        |
| `device`, `network`, `uuid`                                                                         | Device and UUID lookups return immediately using platform/native APIs. Connectivity status uses platform/browser observers. Reachability uses asynchronous fetch. UUID startup on web can wait for WASM.                                                                                    |
| `sqlite`, `storage`                                                                                 | SQLite runs in a native Rust worker or a browser worker and returns Promises. Native storage calls run synchronously on the Rust worker. Browser storage uses synchronous localStorage, with JavaScript hooks and persistence adapters.                                                     |
| `core`, `wasm-runtime`, `styles`, package metadata and Expo plugin                                  | Native core is registered by the host. Browser startup can require WASM and GPU initialization. Styles and packaging have build-time entry points.                                                                                                                                          |

## Game engine

- World creation, simulation, Rapier physics, scene queries, transform batches, animation
  state, particles, timers, and scoreboard operations use the native worker. Rust continues to
  publish render buffers in place. React delivers collisions, timers, and animation completion.
- The platform clock schedules `GameView.onUpdate` through React Native. The Rust worker
  prepares submissions and the render thread draws the queued frames, including the backdrop,
  overlay, and skinned instances. The browser uses its own animation clock and WASM.
- Native synchronous asset processing covers meshes, model and texture decode, font
  geometry, optimization, path extrusion, terrain and procedural generation, and cache
  operations. Existing asynchronous loaders return their Promises and use background
  decoding. JavaScript-only helpers still include geometry expressions, curve/path construction,
  color helpers, and arbitrary callbacks in APIs such as `parametricSurface` and `deformGeometry`.
- Game input and application logic include JavaScript. This covers `Joystick`,
  `useJoystick`, `createKeyboardInput`, custom `RenderSource.update`, `GameView` input and
  stats handlers, and `afterNextFrame`.

JavaScript callbacks and React reconciliation require their current runtime. An entirely
synchronous public surface would require changing Promise-returning APIs and operations driven
by user input, device events, or browser I/O. This change preserves those contracts and keeps
immediate engine calls synchronous across the native boundary.
