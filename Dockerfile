FROM node:22-alpine
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATA_DIR=/data
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs
COPY package.json package-lock.json ./
RUN npm ci --include=dev
COPY . .
RUN npm run build && \
    cp -r .next/static .next/standalone/.next/static && \
    cp -r public .next/standalone/public && \
    rm -rf node_modules .next/cache /root/.npm && \
    mkdir -p /data && \
    chown -R nextjs:nodejs /app /data
ENV NODE_ENV=production
USER nextjs
EXPOSE 3000
CMD ["node", ".next/standalone/server.js"]
