# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
WORKDIR /app

# 1. Install all dependencies for building SPA + Express bundle
FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm install --no-audit --no-fund

# 2. Build Vite frontend + esbuild server & seed bundles
FROM deps AS builder
ARG VITE_API_BACKEND=mysql
ENV VITE_API_BACKEND=$VITE_API_BACKEND
COPY . .
RUN npm run build && npx esbuild src/server/db/seed.ts --bundle --platform=node --format=cjs --packages=external --outfile=dist/seed.cjs

# 3. Slim production runtime image
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000

RUN addgroup -S tripbone && adduser -S tripbone -G tripbone

COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public
COPY --from=builder /app/src/server/db/schema ./src/server/db/schema
COPY --from=builder /app/src/server/db/migrations ./src/server/db/migrations
COPY --from=builder /app/drizzle.config.ts ./drizzle.config.ts

RUN mkdir -p /app/uploads && chown -R tripbone:tripbone /app/uploads
USER tripbone

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "dist/server.cjs"]
