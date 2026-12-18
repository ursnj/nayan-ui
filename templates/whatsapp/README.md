# WhatsApp template

Relay Chat is a messaging starter built from the Nayan UI Blank template. It runs on web and Expo for iOS and Android, with a Node.js NestJS server and PostgreSQL.

## Run locally

Run these commands from `templates/whatsapp`. The committed `.env` configures the loopback-only Docker database with dummy credentials. Supply your own `DATABASE_URL` and `POSTGRES_PASSWORD` through the environment for a different deployment.

```sh
bun install --frozen-lockfile
docker compose up -d --wait
bun run server
```

Run `bun run web` in another terminal and open [Relay Chat](http://127.0.0.1:5173). On an iPhone simulator, run `bun run ios`. On an Android emulator, run `bun run android`. Expo builds the app with the Nayan UI SQLite native feature enabled.

Create two accounts. On one client, open **New message** and enter the other account’s username. Enter several usernames and a group name to start a group. Sign in to the receiving account in another browser profile or on mobile to verify live messaging.

## Architecture

- `server/` authenticates registration, sign-in, and sign-out over HTTP. Socket.IO carries conversation creation, typing, message sends, and history sync over WebSockets.
- PostgreSQL owns users, sessions, room membership, and accepted messages. Message IDs make retries idempotent. Clients resume from their last committed cursor after reconnecting.
- `shared/` contains the same authentication, messaging, SQLite cache, offline queue, unread logic, and display formatting for web and mobile. Device SQLite keeps cached conversations and history, read state, and pending sends. Session tokens live in memory. Sign in again after a full app restart to access the cache and resume queued sends.
- The local server binds to loopback. To use a different server, set `VITE_CHAT_SERVER_URL` for web or `EXPO_PUBLIC_CHAT_SERVER_URL` for mobile. The server supports `CHAT_HOST`, `CHAT_PORT`, `CHAT_ALLOWED_ORIGINS`, and `CHAT_PUBLIC_ORIGIN`. For a shared deployment, serve HTTP and WebSocket traffic through TLS and configure the actual client origins.
- The web cache uses OPFS, which needs a secure browser context such as localhost.

Run `bun run typecheck` and `bun run web:build` to check the clients. Run `bun run server:test` with PostgreSQL running to verify authenticated WebSocket delivery, typing, membership, reconnect cursors, and persistence in an isolated PostgreSQL schema.

## Server events

| Event | Behavior |
| --- | --- |
| `chat:sync` | Returns authorized conversations and a page of accepted messages after a cursor. |
| `chat:create` | Creates a direct or group conversation for the requested usernames. |
| `chat:send` | Persists a message and acknowledges it with the server timestamp. |
| `chat:changed` | Prompts connected members to fetch newly committed data. |
| `chat:typing` | Sends an ephemeral indicator to the other members of the conversation. |
