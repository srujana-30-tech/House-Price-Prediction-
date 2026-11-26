"""
HOMESCAPE AI — Feature Engineering
===================================
Custom sklearn transformer that creates new meaningful features
from the raw Ames Housing dataset BEFORE preprocessing.

WHY a custom transformer?
  - sklearn Pipelines require transformers with fit/transform methods
  - By putting this inside the pipeline, it runs on BOTH training and
    new prediction data automatically — no risk of forgetting a step
  - It prevents data leakage because fit() does nothing here (all
    operations are deterministic from the input alone)

FEATURES ADDED:
  HouseAge        — How old the house is at sale time
  RemodelAge      — Years since last remodel at sale time
  TotalBathrooms  — Full baths + 0.5 * half baths (above + basement)
  TotalLivingArea — GrLivArea + TotalBsmtSF (true living space)
  TotalPorchArea  — All porch types summed
  TotalSF         — Basement + 1st floor + 2nd floor (no double count)
  HasGarage       — Binary: 1 if GarageArea > 0
  HasPool         — Binary: 1 if PoolArea > 0
  IsRemodeled     — Binary: 1 if YearRemodAdd != YearBuilt
"""

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin


class HouseFeatureEngineer(BaseEstimator, TransformerMixin):
    """
    Adds domain-specific engineered features.

    Parameters
    ----------
    None — all feature creation is deterministic from raw columns.
    """

    # Columns we read (must exist in input DataFrame)
    REQUIRED_COLS = [
        "YrSold", "YearBuilt", "YearRemodAdd",
        "FullBath", "HalfBath", "BsmtFullBath", "BsmtHalfBath",
        "GrLivArea", "TotalBsmtSF",
        "WoodDeckSF", "OpenPorchSF", "EnclosedPorch",
        "3SsnPorch", "ScreenPorch",
        "1stFlrSF", "2ndFlrSF",
        "GarageArea", "PoolArea",
    ]

    def fit(self, X, y=None):
        """
        Nothing to learn from training data — all features are
        computed purely from the row values, so fit() is a no-op.
        """
        return self

    def transform(self, X):
        """
        Create new columns and return the enriched DataFrame.
        Input X can be a DataFrame or numpy array; we always work
        with a DataFrame internally.
        """
        # Work on a copy so we never mutate the caller's data
        df = X.copy() if isinstance(X, pd.DataFrame) else pd.DataFrame(X)

        # --- Age features ---
        # HouseAge: newer houses typically sell for more
        df["HouseAge"] = df["YrSold"] - df["YearBuilt"]
        df["HouseAge"] = df["HouseAge"].clip(lower=0)   # guard against bad data

        # RemodelAge: recently remodeled houses retain value better
        df["RemodelAge"] = df["YrSold"] - df["YearRemodAdd"]
        df["RemodelAge"] = df["RemodelAge"].clip(lower=0)

        # --- Bathroom aggregate ---
        # Buyers care about total baths, not which floor they're on.
        # Half-baths count as 0.5 (no shower/tub).
        df["TotalBathrooms"] = (
            df.get("FullBath", 0).fillna(0)
            + 0.5 * df.get("HalfBath", 0).fillna(0)
            + df.get("BsmtFullBath", 0).fillna(0)
            + 0.5 * df.get("BsmtHalfBath", 0).fillna(0)
        )

        # --- Living area ---
        # GrLivArea = above-grade only; adding basement gives true size.
        # We fill NaN basement with 0 (no basement).
        df["TotalLivingArea"] = (
            df.get("GrLivArea", 0).fillna(0)
            + df.get("TotalBsmtSF", 0).fillna(0)
        )

        # --- Porch area ---
        # Buyers value outdoor space; aggregating is cleaner than 5 sparse cols.
        porch_cols = ["WoodDeckSF", "OpenPorchSF", "EnclosedPorch",
                      "3SsnPorch", "ScreenPorch"]
        df["TotalPorchArea"] = sum(
            df.get(c, 0).fillna(0) for c in porch_cols
        )

        # --- Total square footage (no double counting) ---
        # 1stFlrSF + 2ndFlrSF + TotalBsmtSF avoids overlap with GrLivArea
        df["TotalSF"] = (
            df.get("1stFlrSF", 0).fillna(0)
            + df.get("2ndFlrSF", 0).fillna(0)
            + df.get("TotalBsmtSF", 0).fillna(0)
        )

        # --- Binary flags ---
        df["HasGarage"] = (df.get("GarageArea", 0).fillna(0) > 0).astype(int)
        df["HasPool"]   = (df.get("PoolArea", 0).fillna(0)   > 0).astype(int)
        df["IsRemodeled"] = (
            df.get("YearRemodAdd", 0).fillna(0) != df.get("YearBuilt", 0).fillna(0)
        ).astype(int)

        return df
