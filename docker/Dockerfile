# docker/Dockerfile
# syntax=docker/dockerfile:1

FROM node:20-alpine AS deps
WORKDIR /app

# Optional: native deps (nur falls du welche brauchst; kann sonst raus)
# RUN apk add --no-cache libc6-compat

# Nur package Dateien zuerst (Layer caching)
COPY package*.json ./
RUN npm ci --omit=dev

FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=9469

# Security: nicht als root laufen
RUN addgroup -S nodeapp && adduser -S nodeapp -G nodeapp

# Production node_modules aus deps Stage übernehmen
COPY --from=deps /app/node_modules ./node_modules

# App-Code kopieren
COPY src ./src
COPY config ./config
COPY docker/entrypoint.sh ./entrypoint.sh

# Ausführbar machen
RUN chmod +x /app/entrypoint.sh \
  && chown -R nodeapp:nodeapp /app

USER nodeapp

EXPOSE 9469

# Convention: Config wird typischerweise als Volume gemountet und per ENV referenziert
# z.B. EXPORTER_CONFIG=/config/exporter.yaml
ENTRYPOINT ["/app/entrypoint.sh"]

