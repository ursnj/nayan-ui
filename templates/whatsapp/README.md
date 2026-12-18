# Gather social-network template

Gather has Home, Community, Chats, Notifications, and Account tabs on web, iOS, and Android. The clients share one Nayan UI interface and the same server integration. Home shows real posts from registered users. Members can create and join communities, publish posts with photos, like and comment, open direct and group chats from the user directory, and edit their display name and bio.

## Run locally

From `templates/whatsapp`, install dependencies, start PostgreSQL, and start the Node.js NestJS server. The committed `.env` contains dummy credentials for the loopback-only Docker setup.

```sh
bun install --frozen-lockfile
docker compose up -d --wait
bun run server
```

In separate terminals, run `bun run web` for [the browser app](http://127.0.0.1:5173), `bun run ios` for an iPhone simulator, or `bun run android` for an Android emulator. Expo builds Nayan UI’s components and image picker into the native apps.

Use **Share** on a post to open its share preview. Mobile can share the preview as a PNG through the system share sheet. Browsers with system sharing can share the post text and photo, and **Copy post** copies the text and photo URL on any supported clipboard.

The local server seeds demo profiles, communities, posts, comments, notifications, and chat history once. Sign in as `demo_alex` or `demo_maya` with the demo password `relay-demo-local-2026`, or create a new account. Set `CHAT_SEED_DEMO=false` before starting with a database that should remain empty. The demo seed runs only on loopback in development.

## Data and images

- PostgreSQL stores accounts, sessions, posts, reactions, comments, memberships, notifications, and chat history. Clients fetch data from the server and use authenticated WebSockets for live changes.
- The browser restores its session using an HTTP-only cookie. Mobile holds its session token in memory. Chat history is loaded from PostgreSQL after sign-in.
- Bundled photos and uploaded photos share `server/public/images/`. The Node.js server validates and re-encodes uploads as JPEGs and generates the file names. New uploads are ignored by Git. Back up this directory with the database if hosting the app beyond local development.
- Bundled demo photos are the [pink facade by Diana Krotova](https://unsplash.com/photos/a-pink-building-with-palm-trees-on-the-balcony-6QCRSF_tWHg), [lakeside hike](https://unsplash.com/photos/a-person-walking-up-a-hill-towards-a-body-of-water-_AzAQpYbkbM), and [workspace by Magne](https://unsplash.com/photos/macbook-pro-on-brown-wooden-table-hjRT8XZ-S9w).

Use `VITE_CHAT_SERVER_URL` or `EXPO_PUBLIC_CHAT_SERVER_URL` to select an alternate backend. For a shared deployment, use private database credentials, HTTPS, same-site web and API origins, `CHAT_COOKIE_SECURE=true`, and an explicit `CHAT_ALLOWED_ORIGINS` list.

With PostgreSQL running, use `bun run typecheck`, `bun run web:build`, and `bun run server:test` to verify the template.
