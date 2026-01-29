# Java Judge Container
# Secure, isolated environment for executing Java solutions

FROM openjdk:17-slim

# Create non-root user
RUN useradd -m -u 1000 coderunner && \
    mkdir -p /app /tmp/workspace && \
    chown -R coderunner:coderunner /app /tmp/workspace

# Install minimal dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    time \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy runner script
COPY Runner.java /app/Runner.java

# Pre-compile runner
RUN javac Runner.java && \
    chown -R coderunner:coderunner /app

USER coderunner

# Resource limits set via docker run:
# -m 512MB (Java needs more memory for JVM)
# --cpus=1
# Timeout: 10s (enforced by orchestrator)

ENTRYPOINT ["java", "Runner"]
