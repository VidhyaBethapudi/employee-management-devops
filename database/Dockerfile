# Stage 1: Prepare initialization script
FROM alpine:3 AS builder

WORKDIR /build

COPY init.sql .
RUN chmod 644 init.sql

# Stage 2: PostgreSQL runtime
FROM postgres:17-alpine

COPY --from=builder /build/init.sql \
    /docker-entrypoint-initdb.d/01-init.sql

EXPOSE 5432
