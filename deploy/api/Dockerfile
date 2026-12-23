# API em Go. O binário já vem compilado e testado do job "build" do .github/workflows/deploy.yml.
# Contexto: raiz do repositório.
FROM gcr.io/distroless/static-debian12:nonroot
COPY dist-api/guitar-api /guitar-api
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=5s --start-period=40s --retries=3 CMD ["/guitar-api", "saude"]
ENTRYPOINT ["/guitar-api"]
