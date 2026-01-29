# C++ Judge Container
# Secure, isolated environment for executing C++ solutions

FROM gcc:11

# Create non-root user
RUN useradd -m -u 1000 coderunner && \
    mkdir -p /app /tmp/workspace && \
    chown -R coderunner:coderunner /app /tmp/workspace

# Install minimal dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    time \
    nlohmann-json3-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy runner
COPY runner.cpp /app/runner.cpp

# Pre-compile runner
RUN g++ -std=c++17 -O2 -o /app/runner /app/runner.cpp && \
    chown -R coderunner:coderunner /app

USER coderunner

# Resource limits via docker run:
# -m 256MB
# --cpus=1
# Timeout: 10s

ENTRYPOINT ["/app/runner"]
