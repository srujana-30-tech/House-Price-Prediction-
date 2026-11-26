"""
HOMESCAPE AI — Evaluation Utilities
=====================================
Computes MAE, MSE, RMSE, R² for a fitted model on a given dataset.
Saves results to outputs/metrics.json and outputs/cv_results.json.

WHY these metrics?
  MAE  — Average dollar error; easy to explain ("off by $X on average")
  MSE  — Penalises large errors more (squaring amplifies outliers)
  RMSE — Same units as SalePrice (dollars); most common in regression
  R²   — "How much variance does the model explain?" 1.0 = perfect

We always evaluate in ORIGINAL dollar scale (not log scale) because
that's what matters to users, even though we train on log(SalePrice).
TransformedTargetRegressor.predict() automatically reverses the log.
"""

import json
import os
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib
matplotlib.use("Agg")          # Non-interactive backend (safe on servers)
import seaborn as sns
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import cross_val_score


OUTPUTS_DIR = os.path.join(os.path.dirname(__file__), "..", "outputs")


def compute_metrics(y_true, y_pred, model_name: str = "Model") -> dict:
    """
    Compute regression metrics in original dollar scale.

    Parameters
    ----------
    y_true  : array-like — actual SalePrice values
    y_pred  : array-like — predicted SalePrice values
    model_name : str — label for display

    Returns
    -------
    dict with keys: model, MAE, MSE, RMSE, R2
    """
    y_true = np.array(y_true)
    y_pred = np.array(y_pred)

    mae  = mean_absolute_error(y_true, y_pred)
    mse  = mean_squared_error(y_true, y_pred)
    rmse = np.sqrt(mse)
    r2   = r2_score(y_true, y_pred)

    return {
        "model": model_name,
        "MAE":   round(float(mae),  2),
        "MSE":   round(float(mse),  2),
        "RMSE":  round(float(rmse), 2),
        "R2":    round(float(r2),   6),
    }


def run_cross_validation(pipeline, X, y, model_name: str, cv: int = 5) -> dict:
    """
    Run k-fold cross-validation using NEGATIVE RMSE as the scorer.
    Returns mean and std RMSE in original dollar scale.

    WHY negative RMSE? sklearn's cross_val_score always maximises;
    using neg_root_mean_squared_error means higher = better.
    We negate back to get positive RMSE.

    Note: y should be RAW SalePrice (not log). The pipeline handles
    log transform internally via TransformedTargetRegressor.
    """
    scores = cross_val_score(
        pipeline, X, y,
        cv=cv,
        scoring="neg_root_mean_squared_error",
        n_jobs=-1,
    )
    rmse_scores = -scores  # convert negative to positive

    return {
        "model":    model_name,
        "cv_folds": cv,
        "RMSE_mean": round(float(rmse_scores.mean()), 2),
        "RMSE_std":  round(float(rmse_scores.std()),  2),
        "RMSE_all":  [round(float(s), 2) for s in rmse_scores],
    }


def save_metrics(all_metrics: list, best_model_name: str, output_dir: str = OUTPUTS_DIR):
    """
    Save evaluation metrics for all models to outputs/metrics.json.

    Format
    ------
    {
      "best_model": "Random Forest",
      "models": [ { model, MAE, MSE, RMSE, R2 }, ... ]
    }
    """
    os.makedirs(output_dir, exist_ok=True)
    payload = {
        "best_model": best_model_name,
        "models": all_metrics,
    }
    path = os.path.join(output_dir, "metrics.json")
    with open(path, "w") as f:
        json.dump(payload, f, indent=2)
    print(f"  ✓ Saved {path}")


def save_cv_results(cv_results: list, output_dir: str = OUTPUTS_DIR):
    """Save cross-validation results to outputs/cv_results.json."""
    os.makedirs(output_dir, exist_ok=True)
    path = os.path.join(output_dir, "cv_results.json")
    with open(path, "w") as f:
        json.dump(cv_results, f, indent=2)
    print(f"  ✓ Saved {path}")


def print_comparison_table(all_metrics: list, best_model_name: str):
    """Print a formatted comparison table to stdout."""
    print("\n" + "="*65)
    print(f"{'MODEL COMPARISON':^65}")
    print("="*65)
    print(f"{'Model':<22} {'MAE':>10} {'RMSE':>12} {'R²':>8}")
    print("-"*65)
    for m in all_metrics:
        marker = " ◀ BEST" if m["model"] == best_model_name else ""
        print(f"{m['model']:<22} ${m['MAE']:>9,.0f} ${m['RMSE']:>11,.0f} {m['R2']:>8.4f}{marker}")
    print("="*65 + "\n")
