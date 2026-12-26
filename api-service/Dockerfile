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
COPY api-service api-service
RUN npm run build -w @messaging/shared -w @messaging/database -w api-service

FROM base AS prod-deps
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --ignore-scripts -w @messaging/shared -w @messaging/database -w api-service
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
COPY --from=build /app/api-service/package.json api-service/
COPY --from=build /app/api-service/dist api-service/dist
WORKDIR /app/api-service
CMD ["node", "dist/main.js"]
