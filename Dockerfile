FROM node:22-alpine
WORKDIR /app
COPY server.mjs index.html app.js nlu.js i18n.js i18n.extra.js manifest.webmanifest icon.svg ./
COPY portal ./portal
ENV PORT=3000
EXPOSE 3000
USER node
CMD ["node", "server.mjs"]
