# syntax=docker/dockerfile:1.19
ARG BUN_VERSION=canary

# The website and its game bundle use the workspace engine.
FROM rust:1.99-bookworm AS engine-wasm
WORKDIR /app/packages/nayan-ui
RUN apt-get update && apt-get install -y --no-install-recommends clang && rm -rf /var/lib/apt/lists/*
COPY packages/nayan-ui/native/core/Cargo.lock /tmp/nayan-engine-Cargo.lock
RUN rustup target add wasm32-unknown-unknown && \
    version="$(awk '/^name = "wasm-bindgen"$/ { getline; print $3; exit }' /tmp/nayan-engine-Cargo.lock | tr -d '"')" && \
    cargo install wasm-bindgen-cli --locked --version "$version"
COPY packages/nayan-ui/native ./native
RUN native/core/scripts/build-web.sh

# Install dependencies only when needed
FROM oven/bun:${BUN_VERSION}-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copy monorepo root files for workspace resolution
COPY package.json bun.lock bunfig.toml ./

# Copy all workspace package.json files
COPY packages/nayan-ui/package.json ./packages/nayan-ui/package.json
COPY packages/website/package.json ./packages/website/package.json
# Mount the archive only during install so it stays out of the image layers.
RUN --mount=type=bind,source=packages/website/scripts/nayan-games.tgz,target=/app/packages/website/scripts/nayan-games.tgz \
    bun install --frozen-lockfile

# Rebuild the source code only when needed
FROM oven/bun:${BUN_VERSION}-alpine AS builder
WORKDIR /app
COPY --from=deps /app ./
COPY --exclude=packages/website/scripts/nayan-games.tgz . .

ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=engine-wasm /app/packages/nayan-ui/native/core/build/web ./packages/nayan-ui/native/core/build/web
RUN cd packages/nayan-ui && bun scripts/build-web.mjs

# Build website (Next.js)
RUN bun run --filter @nayan-ui/website build

# Production image, copy all the files and run next.
# The image and PDF tools use native modules on the Node.js production runtime.
FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# libvips uses Fontconfig and DejaVu to draw text on image watermarks.
RUN apk add --no-cache libc6-compat fontconfig ttf-dejavu && \
    addgroup --system --gid 1001 bunjs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/packages/website/public ./packages/website/public

# Automatically leverage output traces to reduce image size
COPY --from=builder --chown=nextjs:bunjs /app/packages/website/.next/standalone ./
COPY --from=builder --chown=nextjs:bunjs /app/packages/website/.next/static ./packages/website/.next/static

# Set prerender cache permissions and remove source maps.
RUN mkdir -p packages/website/.next && chown nextjs:bunjs packages/website/.next && \
    find . -name '*.map' -delete

USER nextjs

EXPOSE 7100

ENV PORT=7100
ENV HOSTNAME="0.0.0.0"

# Swarm replaces a task that stops answering.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:7100/api/health || exit 1

CMD ["node", "--expose-gc", "packages/website/server.js"]
