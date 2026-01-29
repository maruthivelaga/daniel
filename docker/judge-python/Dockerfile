# Python Judge Container
# Secure, isolated environment for executing Python solutions

FROM python:3.11-slim

# Create non-root user for security
RUN useradd -m -u 1000 coderunner && \
    mkdir -p /app /tmp/workspace && \
    chown -R coderunner:coderunner /app /tmp/workspace

# Install minimal dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    time \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy execution script
COPY runner.py /app/runner.py

# Switch to non-root user
USER coderunner

# Resource limits (enforced by Docker run command)
# Memory: 256MB
# CPU: 1 core
# Time: 10 seconds

# Disable network access (set in docker run)
# Read-only filesystem except /tmp (set in docker run)

ENTRYPOINT ["python3", "/app/runner.py"]
