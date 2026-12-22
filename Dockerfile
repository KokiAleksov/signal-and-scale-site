# syntax=docker/dockerfile:1

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
# The page is prerendered during the build, so the public address is needed here.
ARG SITE_URL
ENV SITE_URL=$SITE_URL
# Polar product ids turn on each edition's buy button (not secret).
ARG POLAR_PRODUCT_QUICK_START
ARG POLAR_PRODUCT_FIELD
ARG POLAR_PRODUCT_MASTER
ENV POLAR_PRODUCT_QUICK_START=$POLAR_PRODUCT_QUICK_START \
    POLAR_PRODUCT_FIELD=$POLAR_PRODUCT_FIELD \
    POLAR_PRODUCT_MASTER=$POLAR_PRODUCT_MASTER
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_OUTPUT=standalone
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# Pass POLAR_ACCESS_TOKEN (and POLAR_ENV=sandbox for tests) with `docker run -e`.
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
