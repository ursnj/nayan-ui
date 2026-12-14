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

# Build the Next.js standalone tree and its Bun AOT executable.
RUN bun run --filter @nayan-ui/website build

# Compile-in-place binds the executable to the build paths of the traced files.
FROM alpine:3.24 AS runner
WORKDIR /app/packages/website/.next/standalone

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# libvips uses Fontconfig and DejaVu to draw text on image watermarks.
RUN apk add --no-cache libc6-compat libstdc++ fontconfig ttf-dejavu && \
    addgroup --system --gid 1001 bunjs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:bunjs /app/packages/website/.next/standalone ./

RUN find . -name '*.map' -delete

USER nextjs

EXPOSE 7100

ENV PORT=7100
ENV HOSTNAME="0.0.0.0"

# Swarm replaces a task that stops answering.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:7100/api/health || exit 1

CMD ["./nayan-website"]
