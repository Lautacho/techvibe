FROM node:22-slim

RUN mkdir -p /home/node/app && chown -R node:node /home/node/app
USER node
WORKDIR /home/node/app

COPY --chown=node:node package*.json ./
RUN npm install --include=dev

COPY --chown=node:node . .
RUN npm run build && mkdir -p /home/node/app/data

ENV NODE_ENV=production
ENV PORT=7860

EXPOSE 7860

CMD ["npx", "tsx", "server.ts"]
