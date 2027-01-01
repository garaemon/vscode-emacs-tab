# Build the sample service.
FROM node:22-slim AS build
ARG VERSION=1.0
ENV NODE_ENV=production \
    APP_VERSION=$VERSION
WORKDIR /app
RUN apt-get update && \
    # The image has no compiler.
    apt-get install -y \
    build-essential \
    && rm -rf /var/lib/apt/lists
COPY --from=build --chown=node:node \
    package.json package-lock.json ./

FROM node:22-slim
COPY --from=build /app /app
EXPOSE 8080
CMD ["node", \
    "server.js"]
