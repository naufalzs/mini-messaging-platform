FROM node:22-alpine AS base
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY database/package.json database/
COPY api-service/package.json api-service/
COPY worker-service/package.json worker-service/
COPY frontend/package.json frontend/

FROM base AS build
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts
COPY tsconfig.base.json ./
COPY shared shared
COPY database database
COPY worker-service worker-service
RUN npm run build -w @messaging/shared -w @messaging/database -w worker-service

FROM base AS prod-deps
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --ignore-scripts -w @messaging/shared -w @messaging/database -w worker-service
COPY database/prisma database/prisma
RUN npm exec -w @messaging/database -- prisma generate

FROM node:22-alpine AS runtime
RUN apk add --no-cache openssl
ENV NODE_ENV=production
WORKDIR /app
COPY --from=prod-deps /app/node_modules node_modules
COPY --from=prod-deps /app/package.json ./
COPY --from=build /app/shared/package.json shared/
COPY --from=build /app/shared/dist shared/dist
COPY --from=build /app/database/package.json database/
COPY --from=build /app/database/dist database/dist
COPY --from=build /app/database/prisma database/prisma
COPY --from=build /app/worker-service/package.json worker-service/
COPY --from=build /app/worker-service/dist worker-service/dist
WORKDIR /app/worker-service
CMD ["node", "dist/main.js"]
