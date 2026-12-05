// Shared with the structured data in app/games/page.tsx: an FAQPage or HowTo that disagrees with the
// visible copy is a violation, so both read these.
import { Code2, Settings2, Smartphone, Sparkles, Volume2, Zap } from "@/design/Icons";

export const FEATURES = [
  {
    icon: Zap,
    title: "Native engine speed",
    body: "Rendered by the Nayan Game Engine: Rust and wgpu on iOS and Android, WebAssembly with WebGPU or WebGL2 in browsers.",
  },
  {
    icon: Smartphone,
    title: "Apps and websites",
    body: "One package for Expo development builds and React websites, with keyboard play on the web.",
  },
  {
    icon: Sparkles,
    title: "Complete game screens",
    body: "Scoreboard, Start/Stop, results card, loading screen and particle effects come with every game.",
  },
  {
    icon: Volume2,
    title: "Sound and haptics",
    body: "Engine-mixed sound effects and native haptics, muted while paused or in the background.",
  },
  {
    icon: Settings2,
    title: "One settings model",
    body: "The same GameSettings, settings modal, light and dark themes and pause prop for every game.",
  },
  {
    icon: Code2,
    title: "Developer friendly",
    body: "TypeScript props, one onEndGame report per run, and only the game you open is loaded.",
  },
];

export const STEPS = [
  {
    title: "Install",
    body: "Install your authorized copy of nayan-games alongside nayan-ui in an Expo development build or a React website.",
  },
  {
    title: "Render a game",
    body: "Each game is one component. Load any of them by id with a single game screen.",
  },
  {
    title: "Pass your settings",
    body: "Sounds, haptics, theme and pause come from your app, so every game follows them.",
  },
  {
    title: "Get the result",
    body: "onEndGame reports win, lose or cancel with the score, once per run.",
  },
];

export const FAQS = [
  {
    q: "Are the games free?",
    a: "You can play the browser games for free. The private package is available by arrangement, with a paid licence for commercial use.",
  },
  {
    q: "Which platforms do they run on?",
    a: "iOS and Android through an Expo development build or a bare React Native app, and React websites such as Next.js and Vite. Expo Go does not include the engine.",
  },
  {
    q: "How do I add one game to my app?",
    a: "Once you have access to the private package, follow the Installation guide to render one game or load games by id.",
  },
  {
    q: "Can I build my own game the same way?",
    a: "Yes. Build a game documents the screen, constants, game and scene files every game in the library follows, on top of the Nayan Game Engine.",
  },
];
