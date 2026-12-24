# The Go API. The binary arrives already built and tested by .github/workflows/check.yml.
# Context: the root of the repository.
FROM gcr.io/distroless/static-debian12:nonroot
COPY dist-api/guitar-api /guitar-api
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=5s --start-period=40s --retries=3 CMD ["/guitar-api", "health"]
ENTRYPOINT ["/guitar-api"]
