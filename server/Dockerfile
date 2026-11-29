# Multi-stage Production Dockerfile for TYPO Backend Server
FROM node:22-alpine AS builder

WORKDIR /app

# Copy server package manifests
COPY server/package*.json ./
COPY server/prisma ./prisma/

# Install dependencies including Prisma CLI
RUN npm ci

# Copy server source code and tsconfig
COPY server/src ./src/
COPY server/tsconfig.json ./

# Generate Prisma Client and compile TypeScript
RUN npx prisma generate
RUN npm run build

# Prune development dependencies
RUN npm prune --production

# --- Production Runner Stage ---
FROM node:22-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001
ENV HOST=0.0.0.0

# Security: Run as unprivileged node user
USER node

# Copy production artifacts from builder
COPY --chown=node:node --from=builder /app/node_modules ./node_modules
COPY --chown=node:node --from=builder /app/dist ./dist
COPY --chown=node:node --from=builder /app/prisma ./prisma
COPY --chown=node:node --from=builder /app/package*.json ./

EXPOSE 3001

# Graceful process termination with dumb-init/node
CMD ["node", "dist/server.js"]
