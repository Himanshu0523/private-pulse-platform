FROM redis:7-alpine




CMD ["sh", "-c", "redis-server --requirepass ${REDIS_PASSWORD} --appendonly yes --dir /data"]
