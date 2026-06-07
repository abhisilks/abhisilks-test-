# ── Build stage ───────────────────────────────────────────────────────────────
FROM node:20-alpine AS base

WORKDIR /app

# Install dependencies first (layer cache)
COPY server/package*.json ./server/
RUN cd server && npm ci --only=production

# ── Production image ──────────────────────────────────────────────────────────
FROM node:20-alpine AS production

ENV NODE_ENV=production

WORKDIR /app

# Copy installed node_modules from build stage
COPY --from=base /app/server/node_modules ./server/node_modules

# Copy server source
COPY server/ ./server/

# Create upload directories
RUN mkdir -p server/uploads/videos/unboxing \
             server/uploads/videos/returns \
             server/uploads/slides \
             server/logs

# Non-root user for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
RUN chown -R appuser:appgroup /app
USER appuser

WORKDIR /app/server

EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:5000/api/health || exit 1

CMD ["node", "server.js"]
