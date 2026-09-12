# ==============================================================================
# PULSE PLATFORM FRONTEND — DOCKERFILE
# ==============================================================================
FROM node:20-alpine AS dev

WORKDIR /app

# Copy dependency manifests
COPY package*.json ./

# Install frontend dependencies
RUN npm install --no-audit

# Copy client source code
COPY . .

# Expose Vite dev server port
EXPOSE 5173

# Run Vite dev server with host binding
CMD ["npm", "run", "dev", "--", "--host"]
