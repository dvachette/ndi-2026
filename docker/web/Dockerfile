# syntax=docker/dockerfile:1
# Build context: repository root (see compose.yaml)

# ---- build: compile the shared package and the Vue app
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY tsconfig.base.json ./
COPY packages/shared/ packages/shared/
COPY apps/web/ apps/web/
# API origin baked into the bundle when the API has its own domain (empty: same origin, /api)
ARG VITE_API_URL=""
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build -w @ndi-2026/shared -w @ndi-2026/web

# ---- runtime: Apache serving the static build and proxying /api, as an unprivileged user
FROM httpd:2.4
# Allowed in the CSP connect-src (see app.conf); set at run time, empty when same origin
ENV API_ORIGIN=""
# Same origin as a WebSocket (wss://...), for the signaling server; derived from API_ORIGIN at start
ENV API_WS_ORIGIN=""
COPY docker/web/httpd/site.conf docker/web/httpd/app.conf conf/extra/
RUN sed -i 's/^Listen 80$/Listen 8080/' conf/httpd.conf \
 && echo 'Include conf/extra/site.conf' >> conf/httpd.conf \
 && chown -R www-data:www-data logs \
 && httpd -t
COPY --from=build /app/apps/web/dist/ htdocs/
USER www-data
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --retries=3 \
    CMD ["bash", "-c", "exec 3<>/dev/tcp/127.0.0.1/8080 || exit 1"]
# Firefox does not let an https:// CSP source cover wss://: derive it (https -> wss, http -> ws)
CMD ["bash", "-c", "export API_WS_ORIGIN=\"${API_ORIGIN/#http/ws}\"; exec httpd-foreground"]
