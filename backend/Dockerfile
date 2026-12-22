FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi
COPY server.js ./
ARG APP_VERSION=v2
ENV APP_VERSION=$APP_VERSION
EXPOSE 8080
USER node
CMD ["node", "server.js"]
