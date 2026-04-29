FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Install uv
RUN pip install --no-cache-dir uv

# Copy lock files first to leverage Docker layer caching
COPY pyproject.toml uv.lock ./

# Install dependencies from lock file (no dev deps)
RUN uv sync --frozen --no-dev

# Copy application source
COPY src ./src

EXPOSE 8002

# Run via uv to use the managed virtual environment
CMD ["uv", "run", "uvicorn", "src.app.api:app", "--host", "0.0.0.0", "--port", "8002"]
