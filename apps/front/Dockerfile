# The image of the front app (openspec change 261208-1526).
# Build from the repository root:
# docker build -f apps/front/Dockerfile --build-arg NEXT_PUBLIC_API_URL=https://api.example -t template-front .
# `pnpm security:check` checks this file (SEC-05.11, SEC-06.13, SEC-06.15).

# Node.js of .nvmrc, fixed by its digest (DI5). Dependabot updates the digest (DI12).
FROM node:26.14.0-slim@sha256:0266f6c9d930c7e62881a56f737231ea23fc02b0e96703da0784a09032f71389 AS base
WORKDIR /app
# The pnpm version of packageManager. Node.js 26 has no Corepack (DI6).
RUN npm install -g pnpm@10.28.0

# Only the packages of the front app (DI2).
FROM base AS prune
COPY . .
RUN pnpm dlx turbo@2.11.13 prune front --docker

# Install with the lockfile and build the standalone output (DI3, DI10).
FROM base AS build
COPY --from=prune /app/out/json/ ./
RUN pnpm install --frozen-lockfile
COPY --from=prune /app/out/full/ ./
# turbo prune copies no shared root config.
COPY tsconfig.base.json ./
# Next.js puts NEXT_PUBLIC_* into the code at build time (DI11).
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_STANDALONE=true
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm turbo run build --filter=front

FROM node:26.14.0-slim@sha256:0266f6c9d930c7e62881a56f737231ea23fc02b0e96703da0784a09032f71389 AS run
WORKDIR /app
# A deploy enforces the CSP (DI11, SEC-05.8). It can still set CSP_MODE=report-only.
ENV NODE_ENV=production PORT=3001 HOSTNAME=0.0.0.0 CSP_MODE=enforce NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app/apps/front/.next/standalone/ ./
COPY --from=build --chown=node:node /app/apps/front/.next/static/ ./apps/front/.next/static/
COPY --from=build --chown=node:node /app/apps/front/public/ ./apps/front/public/
# No root rights in the container (DI7, SEC-05.11).
USER node
EXPOSE 3001
# Node.js is process 1 and gets SIGTERM from docker stop (DI8).
CMD ["node", "apps/front/server.js"]
