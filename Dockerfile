FROM nginx:1.31.11-alpine

COPY index.html styles.css app.js data.js manifest.webmanifest sw.js /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/health || exit 1
