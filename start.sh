#!/bin/bash
# Render start script — sets PYTHONPATH so 'src/' is importable
export PYTHONPATH="${PYTHONPATH}:$(pwd):$(pwd)/src"
exec python -m uvicorn backend.main:app --host 0.0.0.0 --port "${PORT:-8000}"
