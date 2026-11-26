"""
HOMESCAPE AI — Prediction Script
==================================
Load the saved best model pipeline and predict SalePrice for a new house.

Usage (from project root):
  python src/predict.py

The model accepts RAW input (same columns as train.csv minus SalePrice/Id).
Feature engineering and preprocessing are INSIDE the pipeline, so we just
pass a dict of house attributes and get back a dollar estimate.

TEACHING NOTE:
  When we saved best_model.pkl with joblib, it stored the entire sklearn
  Pipeline object — that includes HouseFeatureEngineer, the preprocessor
  (imputers, encoders, scaler), and the RandomForest+TransformedTarget.
  Loading it back gives us all of that in one object. We just call
  .predict() on a DataFrame with the same columns as training data.
"""

import os
import json
import joblib
import numpy as np
import pandas as pd

# ── Paths ────────────────────────────────────────────────────────────────
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH   = os.path.join(PROJECT_ROOT, "models", "best_model.pkl")
SCHEMA_PATH  = os.path.join(PROJECT_ROOT, "outputs", "schema.json")

# ── Sample house (Ames, Iowa style) ──────────────────────────────────────
SAMPLE_HOUSE = {
    "MSSubClass":   60,
    "MSZoning":     "RL",
    "LotFrontage":  65.0,
    "LotArea":      8450,
    "Street":       "Pave",
    "Alley":        None,           # No alley access → will become "None"
    "LotShape":     "Reg",
    "LandContour":  "Lvl",
    "Utilities":    "AllPub",
    "LotConfig":    "Inside",
    "LandSlope":    "Gtl",
    "Neighborhood": "CollgCr",
    "Condition1":   "Norm",
    "Condition2":   "Norm",
    "BldgType":     "1Fam",
    "HouseStyle":   "2Story",
    "OverallQual":  7,
    "OverallCond":  5,
    "YearBuilt":    2003,
    "YearRemodAdd": 2003,
    "RoofStyle":    "Gable",
    "RoofMatl":     "CompShg",
    "Exterior1st":  "VinylSd",
    "Exterior2nd":  "VinylSd",
    "MasVnrType":   "BrkFace",
    "MasVnrArea":   196.0,
    "ExterQual":    "Gd",
    "ExterCond":    "TA",
    "Foundation":   "PConc",
    "BsmtQual":     "Gd",
    "BsmtCond":     "TA",
    "BsmtExposure": "No",
    "BsmtFinType1": "GLQ",
    "BsmtFinSF1":   706.0,
    "BsmtFinType2": "Unf",
    "BsmtFinSF2":   0.0,
    "BsmtUnfSF":    150.0,
    "TotalBsmtSF":  856.0,
    "Heating":      "GasA",
    "HeatingQC":    "Ex",
    "CentralAir":   "Y",
    "Electrical":   "SBrkr",
    "1stFlrSF":     856,
    "2ndFlrSF":     854,
    "LowQualFinSF": 0,
    "GrLivArea":    1710,
    "BsmtFullBath": 1.0,
    "BsmtHalfBath": 0.0,
    "FullBath":     2,
    "HalfBath":     1,
    "BedroomAbvGr": 3,
    "KitchenAbvGr": 1,
    "KitchenQual":  "Gd",
    "TotRmsAbvGrd": 8,
    "Functional":   "Typ",
    "Fireplaces":   0,
    "FireplaceQu":  None,           # No fireplace
    "GarageType":   "Attchd",
    "GarageYrBlt":  2003.0,
    "GarageFinish": "RFn",
    "GarageCars":   2.0,
    "GarageArea":   548.0,
    "GarageQual":   "TA",
    "GarageCond":   "TA",
    "PavedDrive":   "Y",
    "WoodDeckSF":   0,
    "OpenPorchSF":  61,
    "EnclosedPorch":0,
    "3SsnPorch":    0,
    "ScreenPorch":  0,
    "PoolArea":     0,
    "PoolQC":       None,           # No pool
    "Fence":        None,           # No fence
    "MiscFeature":  None,           # No misc
    "MiscVal":      0,
    "MoSold":       2,
    "YrSold":       2008,
    "SaleType":     "WD",
    "SaleCondition":"Normal",
}


def predict_price(house_dict: dict) -> float:
    """
    Load the best pipeline and predict SalePrice for a single house.

    Parameters
    ----------
    house_dict : dict — raw house attributes (same keys as train.csv cols)

    Returns
    -------
    float — predicted SalePrice in US dollars
    """
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(
            f"Model not found at {MODEL_PATH}.\n"
            "Run: python src/train.py  — to train and save the model."
        )

    print(f"Loading model from: {MODEL_PATH}")
    pipeline = joblib.load(MODEL_PATH)

    # Build a single-row DataFrame (pipeline expects DataFrame input)
    df_input = pd.DataFrame([house_dict])

    # Predict — pipeline handles all feature engineering + preprocessing
    prediction = pipeline.predict(df_input)
    price = float(prediction[0])
    return price


if __name__ == "__main__":
    print("\n" + "="*55)
    print("  HOMESCAPE AI — House Price Prediction")
    print("="*55)

    try:
        price = predict_price(SAMPLE_HOUSE)

        print(f"\n  House: CollgCr neighborhood, 2003, 1710 sqft, Quality 7")
        print(f"\n  ┌─────────────────────────────────────┐")
        print(f"  │  Estimated Sale Price: ${price:>12,.2f}  │")
        print(f"  └─────────────────────────────────────┘")
        print(f"\n  Note: Reflects Ames, Iowa 2006–2010 market prices.")
        print(f"        Not a current market valuation.\n")

    except FileNotFoundError as e:
        print(f"\n  ERROR: {e}\n")
    except Exception as e:
        print(f"\n  Unexpected error: {e}\n")
        raise
