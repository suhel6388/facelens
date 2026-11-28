FROM python:3.12-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 \
    libgl1 \
  && rm -rf /var/lib/apt/lists/*

COPY apps/ai-service/requirements.txt ./requirements.txt
# Slow or flaky registries should not fail the image build outright.
# The cache mount keeps downloaded wheels between build attempts; it is not
# committed to the final image.
ENV PIP_DEFAULT_TIMEOUT=120 \
    PIP_RETRIES=10
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install -r requirements.txt

COPY apps/ai-service/app ./app

RUN useradd --create-home appuser
USER appuser

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

