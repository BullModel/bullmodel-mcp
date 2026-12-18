FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json ./
COPY src ./src
RUN chown -R node:node /app
USER node
ENTRYPOINT ["node", "src/index.mjs"]
