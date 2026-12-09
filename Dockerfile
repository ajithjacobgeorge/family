# Stage 1: Build static web bundle (Node 26 LTS includes Brotli CVE-2026-111497 fix)
FROM node:26-alpine AS web-builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY index.html tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts ./
COPY public ./public
COPY src ./src
RUN npm run build

# Stage 2: Build static HTTP server binary (Go 1.27+ stdlib security fixes, x86-64-v1 for AMD Athlon II)
FROM golang:1.27-alpine AS server-builder

WORKDIR /src
COPY docker/ ./
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 GOAMD64=v1 \
    go build -trimpath -ldflags="-s -w" -o /server .

# Stage 3: Minimal scratch image (~7 MB total)
FROM scratch

COPY --from=server-builder /server /server
COPY --from=web-builder /app/dist /www

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["/server", "-healthcheck"]

ENTRYPOINT ["/server"]
