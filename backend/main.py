"""
HOMESCAPE AI — FastAPI Backend
================================
Run from project root:
  uvicorn backend.main:app --reload --port 8000

Endpoints:
  GET  /api/health              — health check
  GET  /api/schema              — field types, ranges, categories
  POST /api/predict             — predict SalePrice for a house
  GET  /api/metrics             — all model evaluation metrics
  GET  /api/model-comparison    — per-model MAE/RMSE/R² table
  GET  /api/feature-importance  — top feature importances
  GET  /api/cv-results          — cross-validation scores
  GET  /api/residuals           — residuals vs predicted data
  GET  /api/actual-vs-predicted — actual vs predicted scatter data
  POST /api/what-if             — price delta for one field change

TEACHING NOTE:
  FastAPI automatically creates interactive API docs at:
    http://localhost:8000/docs   (Swagger UI)
    http://localhost:8000/redoc  (ReDoc)
"""

import os
import sys
import json
import joblib
import numpy as np
import pandas as pd
from pathlib import Path
from contextlib import asynccontextmanager

# ── Make src/ importable so joblib can unpickle HouseFeatureEngineer ──────
_root = Path(__file__).parent.parent
if str(_root / "src") not in sys.path:
    sys.path.insert(0, str(_root / "src"))
if str(_root) not in sys.path:
    sys.path.insert(0, str(_root))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from backend.schemas import (
    PredictionInput, PredictionResponse,
    WhatIfInput, WhatIfResponse,
    HealthResponse,
)

# ── Paths ────────────────────────────────────────────────────────────────
ROOT         = Path(__file__).parent.parent
MODEL_PATH   = ROOT / "models" / "best_model.pkl"
OUTPUTS_DIR  = ROOT / "outputs"

# ── Global state (loaded once at startup) ─────────────────────────────────
_model    = None
_schema   = None
_defaults = None


def load_assets():
    global _model, _schema, _defaults

    if not MODEL_PATH.exists():
        raise RuntimeError(
            f"Model file not found: {MODEL_PATH}\n"
            "Run: python src/train.py  — to train and save the model."
        )

    _model = joblib.load(MODEL_PATH)
    print(f"  ✓ Model loaded from {MODEL_PATH}")

    schema_path = OUTPUTS_DIR / "schema.json"
    if schema_path.exists():
        with open(schema_path) as f:
            _schema = json.load(f)
        print(f"  ✓ Schema loaded ({len(_schema)} fields)")

    defaults_path = OUTPUTS_DIR / "training_defaults.json"
    if defaults_path.exists():
        with open(defaults_path) as f:
            _defaults = json.load(f)
        print(f"  ✓ Training defaults loaded")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load model on startup, nothing to do on shutdown."""
    print("\nHOMESCAPE AI — Backend starting up...")
    load_assets()
    yield
    print("Backend shutting down.")


# ── App ───────────────────────────────────────────────────────────────────
app = FastAPI(
    title="HOMESCAPE AI API",
    description="House Price Prediction API — Ames, Iowa Dataset",
    version="1.0.0",
    lifespan=lifespan,
)


# ── CORS ──────────────────────────────────────────────────────────────────
# FRONTEND_URL env var on Render = your exact Vercel production URL.
# FRONTEND_URL_EXTRA can hold additional URLs (Vercel preview URLs, etc.)
# We also allow all *.vercel.app origins so preview deployments work.
_frontend_url       = os.getenv("FRONTEND_URL", "")
_frontend_url_extra = os.getenv("FRONTEND_URL_EXTRA", "")

_allowed_origins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
]
for _url in [_frontend_url, _frontend_url_extra]:
    if _url and _url not in _allowed_origins:
        _allowed_origins.append(_url)

# Use allow_origin_regex so all *.vercel.app preview URLs are accepted
# without hardcoding every preview hash.
_origin_regex = r"https://.*\.vercel\.app"

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_origin_regex=_origin_regex,
    allow_credentials=False,   # credentials=False is required when using regex
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept", "Authorization"],
)


# ── Helpers ───────────────────────────────────────────────────────────────

def build_house_df(user_input: dict) -> pd.DataFrame:
    """
    Merge user-supplied fields with training defaults.
    This ensures the pipeline never receives a row with missing columns.
    The pipeline's internal imputers handle remaining NaN values.
    """
    if _defaults is None:
        raise HTTPException(status_code=503, detail="Defaults not loaded.")

    house = dict(_defaults)          # start with all training defaults
    house.update(user_input)         # override with user values
    house.pop("SalePrice", None)     # never pass target into prediction
    house.pop("Id", None)
    return pd.DataFrame([house])


def _load_json(filename: str):
    path = OUTPUTS_DIR / filename
    if not path.exists():
        raise HTTPException(
            status_code=404,
            detail=f"{filename} not found. Run python src/train.py first."
        )
    with open(path) as f:
        return json.load(f)


# ── Endpoints ─────────────────────────────────────────────────────────────

@app.get("/api/health", response_model=HealthResponse, tags=["System"])
def health():
    """Check if the API and model are ready."""
    return HealthResponse(
        status="ok",
        model_loaded=_model is not None,
        schema_loaded=_schema is not None,
    )


@app.get("/api/schema", tags=["Data"])
def get_schema():
    """
    Return field definitions for the prediction form.
    Each field includes: type, label, min, max, median/mode, categories.
    """
    if _schema is None:
        raise HTTPException(status_code=503, detail="Schema not loaded.")
    return _schema


@app.post("/api/predict", response_model=PredictionResponse, tags=["Prediction"])
def predict(payload: PredictionInput):
    """
    Predict SalePrice for a house.
    Only ~20 key fields needed; the rest are filled with training medians/modes.
    """
    if _model is None:
        raise HTTPException(status_code=503, detail="Model not loaded.")

    try:
        house_df  = build_house_df(payload.model_dump(exclude_none=True))
        price     = float(_model.predict(house_df)[0])
        price     = max(price, 0.0)  # guard against negative predictions

        return PredictionResponse(
            predicted_price=round(price, 2),
            model_used=_load_json("metrics.json").get("best_model", "Unknown"),
            currency="USD",
            disclaimer=(
                "Predicted price reflects Ames, Iowa housing market "
                "conditions from 2006–2010. Not a current market valuation."
            ),
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")


@app.get("/api/metrics", tags=["Insights"])
def get_metrics():
    """Return all model evaluation metrics (MAE, RMSE, R²)."""
    return _load_json("metrics.json")


@app.get("/api/model-comparison", tags=["Insights"])
def model_comparison():
    """Return per-model comparison table data."""
    data = _load_json("metrics.json")
    return {"best_model": data["best_model"], "models": data["models"]}


@app.get("/api/feature-importance", tags=["Insights"])
def feature_importance():
    """Return top feature importances."""
    return _load_json("feature_importance.json")


@app.get("/api/cv-results", tags=["Insights"])
def cv_results():
    """Return 5-fold cross-validation results."""
    return _load_json("cv_results.json")


@app.get("/api/residuals", tags=["Insights"])
def residuals():
    """Return residuals vs predicted data for the residual plot."""
    return _load_json("residuals.json")


@app.get("/api/actual-vs-predicted", tags=["Insights"])
def actual_vs_predicted():
    """Return actual vs predicted scatter data (100 validation samples)."""
    return _load_json("predictions_sample.json")


@app.post("/api/what-if", response_model=WhatIfResponse, tags=["Prediction"])
def what_if(payload: WhatIfInput):
    """
    Renovation Simulator: return the price delta when one field changes.
    Calls the model TWICE (base house vs modified house) for a real delta.
    """
    if _model is None:
        raise HTTPException(status_code=503, detail="Model not loaded.")

    try:
        base_dict     = payload.base_house.model_dump(exclude_none=True)
        modified_dict = dict(base_dict)
        modified_dict[payload.changed_field] = payload.new_value

        base_df     = build_house_df(base_dict)
        modified_df = build_house_df(modified_dict)

        base_price     = float(_model.predict(base_df)[0])
        modified_price = float(_model.predict(modified_df)[0])
        delta          = modified_price - base_price

        return WhatIfResponse(
            base_price=round(base_price, 2),
            modified_price=round(modified_price, 2),
            delta=round(delta, 2),
            changed_field=payload.changed_field,
            old_value=base_dict.get(payload.changed_field),
            new_value=payload.new_value,
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"What-if error: {str(e)}")
