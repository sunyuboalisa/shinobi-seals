ARG NODE_IMAGE=registry.kind.internal:5000/node:22-alpine
FROM ${NODE_IMAGE} AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 CONTAINER_BUILD=1 NEXT_PUBLIC_BASE_PATH=/shinobi-seals
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY app ./app
COPY game.mjs expansion.mjs next.config.mjs style.css ./
RUN npm run build

FROM ${NODE_IMAGE}
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=8766
COPY --from=build --chown=node:node /app/.next-release/standalone ./
COPY --from=build --chown=node:node /app/.next-release/static ./.next-release/static
COPY --chown=node:node public ./public
USER node
EXPOSE 8766
CMD ["node", "server.js"]
