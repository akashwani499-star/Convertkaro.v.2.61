FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends qpdf && rm -rf /var/lib/apt/lists/*
WORKDIR /app/api
COPY api/package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY api/server.js ./
COPY public/ /app/public/
COPY test.cjs /app/test.cjs
USER node
RUN TEST_API=1 node --test --test-timeout=15000 ../test.cjs
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node","server.js"]
