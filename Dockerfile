FROM nginx:1.27-alpine
COPY index.html app.js nlu.js i18n.js manifest.webmanifest icon.svg /usr/share/nginx/html/
COPY portal /usr/share/nginx/html/portal
