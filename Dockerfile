# kotaro-web · imagen del frontend (pantallas + BFF)
#
#   docker build -t kotaro-web:dev .
#   docker run --read-only --tmpfs /tmp --cap-drop ALL -e KOTARO_API_URL=... kotaro-web:dev
#
# Multi-etapa: las dependencias y el build no llegan a la imagen final, que solo
# tiene Node y el servidor standalone de Next (sin npm, sin el código fuente).

ARG NODE_IMAGE=node:24-alpine

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts: ningún paquete ejecuta código al instalarse.
RUN npm ci --ignore-scripts --no-audit --no-fund

FROM ${NODE_IMAGE} AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM ${NODE_IMAGE} AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
# Sin npm, npx ni corepack en la imagen final: no hacen falta para correr.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
      /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
    && apk upgrade --no-cache
COPY --from=build --chown=root:root /app/.next/standalone ./
COPY --from=build --chown=root:root /app/.next/static ./.next/static
COPY --from=build --chown=root:root /app/public ./public
# Los archivos son de root y de solo lectura para el proceso; corre como "node".
USER node
EXPOSE 3000
# Sano si el frontend responde y, a través del BFF, la API y su BD también (getReady).
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/bff/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "server.js"]
