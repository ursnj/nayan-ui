# Nayan UI

Game engine and components for React and React Native, with playable games and developer guides.

[![License](https://img.shields.io/npm/l/nayan-ui.svg)](./packages/nayan-ui)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)
[![Website](https://img.shields.io/badge/docs-nayanui.com-black.svg)](https://www.nayanui.com)

---

## Highlights

- [Nayan Components](https://www.nayanui.com/components) and [Nayan Modules](https://www.nayanui.com/modules) provide cross-platform UI and services.
- [Nayan Game Engine](https://www.nayanui.com/game-engine) provides 3D rendering and physics. Try it in [Nayan Playground](https://www.nayanui.com/playground).
- [Nayan Games](https://www.nayanui.com/games) offers games you can play in your browser.
- [Nayan Video Editor](https://www.nayanui.com/video-editor) edits and exports video in the browser.

---

## Packages

| Package | Version | Description |
| --- | --- | --- |
| [nayan-ui](./packages/nayan-ui) | [![npm](https://badge.fury.io/js/nayan-ui.svg)](https://www.npmjs.com/package/nayan-ui) | Game engine for React Native and web |
| [@nayan-ui/website](./packages/website) | Private | Nayan UI website and documentation |

The engine source and SDK documentation live in [packages/nayan-ui](./packages/nayan-ui).
For fire, explosions, confetti, weather and spell effects, see the [particle preset examples](./packages/nayan-ui/README.md#game-particle-effects).

## Engine development

Install just the engine dependencies from a clean checkout:

```sh
bun install --frozen-lockfile --filter nayan-ui
```

Run the [engine workflow](./.github/workflows/npm-publish.yml) from **Actions → Run workflow**.
Select the branch and choose an operation.

- `validate` builds iOS, Android and WebAssembly, runs the tests, and performs an npm dry run.
- `publish` builds, tests, and publishes the version in `packages/nayan-ui/package.json`
  through npm Trusted Publishing.

Both commands run the platform builds in parallel and reuse cached binaries when the Rust inputs match.
Download the tested `nayan-ui` artifact from a successful run. See the
[engine README](./packages/nayan-ui/README.md#development-and-verification) for local builds.

### First npm release

Publish the tested tarball once from an npm account with two-factor authentication.
Download and unzip the workflow's `nayan-ui` artifact, then run the following from that directory.

```sh
npm login --registry=https://registry.npmjs.org
npm publish ./nayan-ui-1.0.0-beta.1.tgz --access public --tag beta --ignore-scripts
```

In the new package's npm settings, add a GitHub Actions trusted publisher with owner `ursnj`,
repository `nayan-ui`, and workflow `npm-publish.yml`. Leave the environment blank and enable
`npm publish`. Use a new package version for the first GitHub Actions release.
[npm Trusted Publishing settings](https://docs.npmjs.com/trusted-publishers/#step-1-add-a-first-trusted-publisher-on-npmjscom)

## Website

[packages/website](./packages/website) (`@nayan-ui/website`) is the Next.js app behind [www.nayanui.com](https://www.nayanui.com). It hosts the component docs, games, developer tool guides and the video editor. It ships as the Docker image `ursnj/nayanui` (port `7100`). Site components, demos, and tooling use the workspace engine.

With the website dependencies installed and the Rust/WASM prerequisites from the engine README available, run:

```sh
bun run website:dev
```

The website dev and production commands build the browser engine when needed. Next.js compiles the website's Tailwind utilities. Run `bun run engine:build:web` after changing the engine source.

Build and start the production website with the Bun canary from `.bun-version`.

```sh
bun run website:build
bun run website:start
```

The production build uses Bun's experimental ahead-of-time compiler on the Next.js standalone output. It writes the executable and its runtime files to `packages/website/.next/standalone`. Keep that directory at its build path so the executable can load Next.js assets and native modules. Rebuild if you move the checkout or change platforms. The Docker image builds and runs the executable at the same path.

## Templates

The [Blank starter](./templates/blank) is a standalone Bun project for web, iOS, and Android. It uses `nayan-ui@1.0.0` from npm.

The [WhatsApp template](./templates/whatsapp) contains Gather, a social network for web, iOS, and Android with a shared Nayan UI interface and a NestJS and PostgreSQL backend.

The [starter CLI instructions](./packages/nayan-ui/README.md#create-a-starter-project) cover creating a new project from npm and running it on web, iOS, or Android.

## Run Gather from the WhatsApp template

Gather runs on the web and Expo for iOS and Android. Both clients use the same Nayan UI components for Home, Community, Chats, Notifications, and Account. NestJS runs on Node.js, and PostgreSQL stores app data.

### Set up PostgreSQL and the server

Install Bun, Node.js 24, and Docker with Docker Compose. For iOS, install Xcode, an iOS simulator runtime, and CocoaPods. For Android, install Android Studio and start an Android emulator.

From the repository root, install the template dependencies and start PostgreSQL. The committed `.env` supplies dummy credentials for the loopback-only Docker database. For a different deployment, provide your own `POSTGRES_PASSWORD` and `DATABASE_URL` as environment variables.

```sh
cd templates/whatsapp
bun install --frozen-lockfile
docker compose up -d --wait
bun run server
```

The server listens on `127.0.0.1:4318`. Check it with `curl http://127.0.0.1:4318/health`. PostgreSQL listens on `127.0.0.1:5439` and keeps data in a Docker volume. To use an existing PostgreSQL instance, set `DATABASE_URL` to its connection string and start the server directly.

### Start the clients

Open a separate terminal in `templates/whatsapp` for each client. Keep the server running.

| Client | Start it |
| --- | --- |
| Web | Run `bun run web` and open [Gather](http://127.0.0.1:5173). |
| iOS | Boot an iPhone simulator and run `bun run ios`. |
| Android | Boot an Android emulator and run `bun run android`. |

The mobile commands build and install the native app with Nayan UI components and its image picker. To reach another backend, set `VITE_CHAT_SERVER_URL` for web or `EXPO_PUBLIC_CHAT_SERVER_URL` for mobile. The Android emulator uses `10.0.2.2:4318` by default. Set `CHAT_ALLOWED_ORIGINS` when using a different web origin, including a different Vite port.

### Try the seeded app

The local server loads demo users, community memberships, posts with images, and chat history on first startup. Sign in as `demo_alex` or `demo_maya` with the local demo password `relay-demo-local-2026`. Create an account to try a fresh profile. To start with an empty database, set `CHAT_SEED_DEMO=false` before the first server launch.

- Open **Home** to browse recent posts, publish a photo, or leave a comment.
- Open **Community** to join a group, browse its posts, or create a new group.
- Open **Chats**, then **New chat**, to select registered users for a direct or group conversation.
- Open **Notifications** for activity, and **Account** to edit your display name and bio.

PostgreSQL holds accounts, timelines, chat history, and notifications. NestJS publishes live changes over authenticated WebSockets. Both bundled images and user uploads are served by the Node.js project from `templates/whatsapp/server/public/images/`.

Run verification from `templates/whatsapp` with PostgreSQL running.

```sh
bun run typecheck
bun run web:build
bun run server:test
```

For deployment options and photo credits, see the [template README](./templates/whatsapp/README.md).

## Quick Start

```bash
git clone --depth 1 https://github.com/ursnj/nayan-ui.git
cd nayan-ui/templates/blank
bun install --frozen-lockfile
bun run web
```

## Repository Structure

```
packages/
  nayan-ui/  nayan-ui  — Game engine and components
  website/   @nayan-ui/website — nayanui.com (Next.js)
templates/
  blank/     Standalone starter for Expo and Vite
  whatsapp/  Gather social-network template for Expo and Vite
.github/     engine CI and website image publishing
```

## Development

This monorepo uses the Bun channel in `.bun-version`. The full checks need the generated engine package. For engine-only work, use the filtered install above.

```bash
bun install --frozen-lockfile
bun run engine:build
```

| Command                     | Description                              |
| --------------------------- | ---------------------------------------- |
| `bun run engine:build`      | Build the engine package                 |
| `bun run engine:typecheck`  | Type-check the engine                     |
| `bun run engine:test`       | Run the engine unit tests                 |
| `bun run website:dev`       | Run the website in development           |
| `bun run website:build`     | Production build of the website          |
| `bun run website:start`     | Serve the production build on port 7100  |
| `bun run format`            | Format the codebase with Bun            |
| `bun run format:check`      | Check formatting without writing files   |
| `bun run lint`              | Run Bun lint across the monorepo          |
| `bun run typecheck`         | Check the engine and website             |
| `bun run test`              | Run the engine and website Bun tests     |
| `bun run clean`             | Remove `node_modules` and build outputs  |

On an open pull request, a collaborator with write access can post `test` as a standalone comment. GitHub Actions verifies the current PR commit with the same library builds and checks used for npm releases and posts the results with a link to the logs. Use `merge` to also merge the verified commit after @ursnj approves it and GitHub's merge requirements are met.

## Publishing

- **Engine package** — manually run **Build and publish nayan-ui**. Choose **validate** for a dry run and a verified tarball, or **publish** to release to npm. Leave **Publish as beta** unchecked for `latest`, or check it for `beta`. The package version comes from `packages/nayan-ui/package.json`.
- **Website** — run the **Publish website docker images** workflow to build and push `ursnj/nayanui:latest`. Requires the `DOCKER_HUB_TOKEN` repository secret.

## Documentation

For detailed documentation, component APIs, examples, and guides, visit **[www.nayanui.com](https://www.nayanui.com)**

## Contributing

We welcome contributions! See the [contribution guide](https://www.nayanui.com/contributions) to learn how to contribute to the repository and development workflow.

## License

MIT

---

Developed with ❤️ by [Niranjan Reddy Devasani](https://github.com/ursnj)
