# The image of the back app (openspec change 261208-1526).
# Build from the repository root: docker build -f apps/back/Dockerfile -t template-back .
# `pnpm security:check` checks this file (SEC-05.11, SEC-06.13, SEC-06.15).

# Node.js of .nvmrc, fixed by its digest (DI5). Dependabot updates the digest (DI12).
FROM node:26.14.0-slim@sha256:0266f6c9d930c7e62881a56f737231ea23fc02b0e96703da0784a09032f71389 AS base
WORKDIR /app
# The pnpm version of packageManager. Node.js 26 has no Corepack (DI6).
RUN npm install -g pnpm@10.28.0

# Only the packages of the back app (DI2).
FROM base AS prune
COPY . .
RUN pnpm dlx turbo@2.11.13 prune back --docker

# Install with the lockfile and build (DI3).
FROM base AS build
COPY --from=prune /app/out/json/ ./
RUN pnpm install --frozen-lockfile
COPY --from=prune /app/out/full/ ./
# turbo prune copies no shared root config.
COPY tsconfig.base.json ./
RUN pnpm turbo run build --filter=back

# The production dependencies only.
FROM base AS deps
COPY --from=prune /app/out/json/ ./
RUN pnpm install --frozen-lockfile --prod

FROM node:26.14.0-slim@sha256:0266f6c9d930c7e62881a56f737231ea23fc02b0e96703da0784a09032f71389 AS run
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/ ./
COPY --from=build /app/packages/shared/dist/ ./packages/shared/dist/
COPY --from=build /app/apps/back/dist/ ./apps/back/dist/
# No root rights in the container (DI7, SEC-05.11).
USER node
EXPOSE 3000
# The slim image has no curl (DI9).
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# Node.js is process 1 and gets SIGTERM from docker stop (DI8, SEC-03.15).
CMD ["node", "--disable-proto=delete", "apps/back/dist/main.js"]
