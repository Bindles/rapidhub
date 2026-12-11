FROM oven/bun:1.4-slim

WORKDIR /app

COPY src ./src
COPY public ./public

ENV HOST=0.0.0.0
ENV PORT=8787
ENV DATABASE_PATH=/data/leaderboard.sqlite

VOLUME ["/data"]
EXPOSE 8787

CMD ["bun", "src/server.ts"]
