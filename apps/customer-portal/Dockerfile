# ══════════════════════════════════════════════════════
# HireOS Next.js App — Production Dockerfile
#
# Multi-stage build:
#   deps    → install npm packages (cached layer)
#   builder → next build with output: standalone
#   runner  → minimal production image
#
# All four portals use this Dockerfile (copy to each app).
# ══════════════════════════════════════════════════════

FROM node:20-alpine AS base

ENV NODE_ENV=production

WORKDIR /app

# ── Stage 1: Install dependencies ──
FROM base AS deps

# Install libc compat for alpine
RUN apk add --no-cache libc6-compat

# Copy workspace manifests for turbo caching
COPY package.json package-lock.json turbo.json ./
COPY packages/ui/package.json          ./packages/ui/
COPY packages/types/package.json       ./packages/types/
COPY packages/utils/package.json       ./packages/utils/
COPY packages/config/                  ./packages/config/

# Copy this app's manifest (set at build time via COPY in compose)
COPY apps/customer-portal/package.json ./apps/customer-portal/

RUN npm ci --frozen-lockfile

# ── Stage 2: Build the Next.js app ──
FROM base AS builder

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages     ./packages

# Copy source
COPY packages/  ./packages/
COPY apps/customer-portal/ ./apps/customer-portal/

# Build args for environment variables baked at build time
ARG NEXT_PUBLIC_API_URL=http://localhost:8000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

# Use Next.js standalone output for minimal image
RUN cd apps/customer-portal && \
    echo '{"output": "standalone"}' | \
    node -e "const fs=require('fs');const nc=JSON.parse(fs.readFileSync('next.config.ts','utf8').replace(/import type.*\n/,'').replace(/export default/,'module.exports='));nc.output='standalone';fs.writeFileSync('next.config.js',`module.exports=${JSON.stringify(nc)}`)" 2>/dev/null || true

WORKDIR /app/apps/customer-portal
RUN npx next build

# ── Stage 3: Production runner ──
FROM base AS runner

RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

# Copy standalone build output
COPY --from=builder --chown=nextjs:nodejs /app/apps/customer-portal/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/customer-portal/.next/static     ./apps/customer-portal/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/customer-portal/public           ./apps/customer-portal/public

USER nextjs
EXPOSE 3000
ENV PORT=3000 HOSTNAME=0.0.0.0

CMD ["node", "apps/customer-portal/server.js"]
