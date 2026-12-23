# Serve o build com nginx. Quem compila é o job "build" do .github/workflows/deploy.yml, num runner do
# GitHub; o servidor só empacota. Contexto: raiz do repositório.
FROM nginxinc/nginx-unprivileged:1-alpine
COPY deploy/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/ /usr/share/nginx/html/
