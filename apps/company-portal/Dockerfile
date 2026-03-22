# ══════════════════════════════════════════
# Company Portal — Production Dockerfile
# Multi-stage: deps → builder → runner
# ══════════════════════════════════════════

FROM node:20-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ── Install dependencies ──
FROM base AS deps
COPY package.json ./
COPY ../../packages/ui/package.json ../../packages/ui/
COPY ../../packages/utils/package.json ../../packages/utils/
COPY ../../packages/types/package.json ../../packages/types/
RUN npm install --frozen-lockfile

# ── Build ──
FROM deps AS builder
COPY . .
COPY ../../packages/ ../../packages/
ARG NEXT_PUBLIC_API_URL=http://localhost:8000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npm run build

# ── Production runner ──
FROM base AS runner
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
