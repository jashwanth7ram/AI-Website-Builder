FROM node:24-bookworm-slim AS build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
ARG VITE_FIREBASE_API_KEY
RUN test -n "$VITE_FIREBASE_API_KEY" && npm run lint && npm run build

FROM node:24-bookworm-slim
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ ./
RUN npm test
COPY --from=build /app/client/dist /app/client/dist
ENV NODE_ENV=production PORT=8000
USER node
EXPOSE 8000
CMD ["node", "index.js"]
