# Сборка: docker build -t studybuddy-service .
FROM node:22-alpine

ENV NODE_ENV=production \
    PORT=4002 \
    DATA_FILE=/data/core.sqlite

WORKDIR /app
COPY package.json ./
COPY shared ./shared
COPY src ./src
RUN mkdir -p /data && chown node:node /data

USER node
VOLUME ["/data"]
EXPOSE 4002
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/health || exit 1

CMD ["node", "--disable-warning=ExperimentalWarning", "src/index.js"]
