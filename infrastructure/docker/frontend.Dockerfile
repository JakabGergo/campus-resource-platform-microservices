FROM node:22-alpine AS build
WORKDIR /workspace
COPY package.json package-lock.json* ./
COPY apps ./apps
COPY packages ./packages
COPY backend ./backend
COPY tsconfig.base.json ./
RUN npm install
ARG WORKSPACE
RUN npm run build --workspace=${WORKSPACE}

FROM nginx:1.27-alpine
COPY infrastructure/docker/static.conf /etc/nginx/conf.d/default.conf
ARG APP_DIR
COPY --from=build /workspace/apps/${APP_DIR}/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
