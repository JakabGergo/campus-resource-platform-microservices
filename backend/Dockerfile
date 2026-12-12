FROM node:22-alpine
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY apps ./apps
COPY packages ./packages
COPY backend ./backend
COPY tsconfig.base.json ./
RUN npm ci
ARG WORKSPACE
RUN npm run build --workspace=${WORKSPACE}
ENV WORKSPACE=${WORKSPACE}
HEALTHCHECK --interval=10s --timeout=3s --retries=10 CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["sh", "-c", "npm run start:prod --workspace=${WORKSPACE}"]
