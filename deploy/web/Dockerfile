# Serves the build with nginx. It is built by .github/workflows/check.yml, on a GitHub runner; the server only packs it.
# Context: the root of the repository.
FROM nginxinc/nginx-unprivileged:1-alpine
COPY deploy/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/ /usr/share/nginx/html/
