# The app is plain files, so it is built once on the build machine's own architecture; only the Caddy stage differs per platform.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM caddy:2-alpine
# MEALIE_URL is the only setting, e.g. http://mealie:9000
ENV MEALIE_URL=http://mealie:9000
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
EXPOSE 80
