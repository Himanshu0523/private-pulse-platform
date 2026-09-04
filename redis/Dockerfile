FROM redis:7-alpine

# The environment variable REDIS_PASSWORD must be set in the Render dashboard.
# We enable AOF (Append Only File) persistence to keep data across restarts
# and set the directory to /data where Render will attach the persistent disk.
CMD ["sh", "-c", "redis-server --requirepass ${REDIS_PASSWORD} --appendonly yes --dir /data"]
