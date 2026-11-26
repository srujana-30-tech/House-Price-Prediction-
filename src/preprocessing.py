"""
HOMESCAPE AI — Preprocessing Pipeline Builder
===============================================
Builds an sklearn ColumnTransformer that handles:
  - NA → "None"/0 for "no facility" columns (from data_description.txt)
  - Median imputation for other numeric columns
  - Most-frequent imputation for other categorical columns
  - OneHotEncoder (handle_unknown='ignore') for all categoricals
  - StandardScaler for all numerics

KEY RULE: fit() is called ONLY on training data.
          transform() is then applied to validation and test sets.
          This prevents data leakage.
"""

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder


# ── Columns where NA means "no such feature", NOT missing data ────────────
# Source: data_description.txt — these get "None" or 0, not median/mode
NA_MEANS_NONE_CAT = [
    "Alley",        # No alley access
    "BsmtQual",     # No basement
    "BsmtCond",     # No basement
    "BsmtExposure", # No basement
    "BsmtFinType1", # No basement
    "BsmtFinType2", # No basement
    "FireplaceQu",  # No fireplace
    "GarageType",   # No garage
    "GarageFinish", # No garage
    "GarageQual",   # No garage
    "GarageCond",   # No garage
    "PoolQC",       # No pool
    "Fence",        # No fence
    "MiscFeature",  # No misc feature
    "MasVnrType",   # No masonry veneer
]

NA_MEANS_ZERO_NUM = [
    "MasVnrArea",   # No masonry veneer → 0 sq ft
    "BsmtFinSF1",   # No basement finishing → 0 sq ft
    "BsmtFinSF2",
    "BsmtUnfSF",
    "TotalBsmtSF",
    "BsmtFullBath",
    "BsmtHalfBath",
    "GarageYrBlt",  # No garage → 0 (will be overridden by HouseAge anyway)
    "GarageCars",
    "GarageArea",
]

# ── Columns to drop entirely ──────────────────────────────────────────────
DROP_COLS = [
    "Id",           # Row identifier — not a feature
    "Utilities",    # Almost constant in training (only 1 non-AllPub row)
]


def get_column_lists(df: pd.DataFrame):
    """
    Given a DataFrame (after feature engineering), return:
      categorical_cols — object dtype columns to OHE
      numeric_cols     — numeric dtype columns to scale
    Excludes drop columns and the target if present.
    """
    df = df.drop(columns=[c for c in DROP_COLS if c in df.columns], errors="ignore")
    df = df.drop(columns=["SalePrice"], errors="ignore")

    categorical_cols = df.select_dtypes(include=["object", "category"]).columns.tolist()
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()

    return categorical_cols, numeric_cols


def build_preprocessor(categorical_cols, numeric_cols):
    """
    Build and return a ColumnTransformer (not yet fitted).

    For categorical columns:
      Step 1 — SimpleImputer(strategy='most_frequent')
      Step 2 — OneHotEncoder(handle_unknown='ignore', sparse_output=False)

    For numeric columns:
      Step 1 — SimpleImputer(strategy='median')
      Step 2 — StandardScaler()

    Note: NA_MEANS_NONE_CAT and NA_MEANS_ZERO_NUM are handled by
          fill_none_zero() BEFORE this transformer runs.
    """

    # Categorical pipeline
    cat_pipeline = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ])

    # Numeric pipeline
    num_pipeline = Pipeline(steps=[
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])

    preprocessor = ColumnTransformer(transformers=[
        ("cat", cat_pipeline, [c for c in categorical_cols]),
        ("num", num_pipeline, [c for c in numeric_cols]),
    ], remainder="drop")

    return preprocessor


def fill_none_zero(df: pd.DataFrame) -> pd.DataFrame:
    """
    Fill columns where NaN truly means 'no facility' with explicit
    'None' (categorical) or 0 (numeric) BEFORE the sklearn imputer runs.

    This is intentionally a plain function (not a transformer) because
    it runs at the start of the full Pipeline via a FunctionTransformer
    wrapper in train.py.
    """
    df = df.copy()

    for col in NA_MEANS_NONE_CAT:
        if col in df.columns:
            df[col] = df[col].fillna("None")

    for col in NA_MEANS_ZERO_NUM:
        if col in df.columns:
            df[col] = df[col].fillna(0)

    return df
