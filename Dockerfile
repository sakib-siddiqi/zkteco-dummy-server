# syntax=docker/dockerfile:1
FROM oven/bun:1.2-alpine AS web-build
WORKDIR /app/web
COPY web/package.json ./
COPY web/bun.lock* ./
RUN bun install
COPY web/ ./
RUN bun run build

FROM oven/bun:1.2-alpine
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --production
COPY src ./src
COPY --from=web-build /app/public ./public
RUN mkdir -p /app/data
ENV DATA_DIR=/app/data
ENV HTTP_PORT=8080
ENV PULL_PORT=4370
EXPOSE 8080 4370
VOLUME ["/app/data"]
CMD ["bun", "run", "src/index.ts"]
