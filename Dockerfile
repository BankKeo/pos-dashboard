# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Build stage: install dependencies and produce the static Vite bundle.
# ---------------------------------------------------------------------------
FROM node:24-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Vite embeds these values at build time. The default API path is proxied by
# nginx at runtime, so the browser only ever talks to this container.
ARG VITE_API_BASE_URL=/api/v1
ARG VITE_API_MODE=live
ARG VITE_APP_NAME=Coffee POS
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_API_MODE=$VITE_API_MODE \
    VITE_APP_NAME=$VITE_APP_NAME

RUN npm run build

# ---------------------------------------------------------------------------
# Runtime stage: nginx serves the SPA and proxies API calls to the host.
# ---------------------------------------------------------------------------
FROM nginx:1.27-alpine AS runtime

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
