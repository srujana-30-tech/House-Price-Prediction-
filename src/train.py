"""
HOMESCAPE AI — Main Training Script
=====================================
This is the heart of the ML pipeline. Run it from the project root:
  python src/train.py

What it does (end to end):
  1. Loads dataset/train.csv and dataset/test.csv
  2. Removes extreme outliers (justified below)
  3. Builds a full sklearn Pipeline:
       HouseFeatureEngineer → fill_none_zero → ColumnTransformer → Model
  4. Trains 4 models: Linear Regression, Ridge, Decision Tree, Random Forest
  5. Evaluates each on a held-out 20% validation set
  6. Runs 5-fold cross-validation
  7. Tunes the two best candidates with RandomizedSearchCV
  8. Saves all metrics, charts, and the best model pipeline
  9. Generates submission.csv for Kaggle
 10. Exports outputs/schema.json for the API/frontend

TEACHING NOTE — Why log1p(SalePrice)?
  SalePrice is right-skewed ($$ outliers pull the mean right).
  log1p makes it more normal, which helps linear models and reduces
  the impact of extreme prices on loss. TransformedTargetRegressor
  wraps our model and automatically does:
    fit:     model.fit(X, log1p(y))
    predict: expm1(model.predict(X))   ← back to dollars
"""

import os
import json
import warnings
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import seaborn as sns
import joblib

from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import FunctionTransformer
from sklearn.model_selection import train_test_split, RandomizedSearchCV, cross_val_score
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.compose import TransformedTargetRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from scipy.stats import randint, uniform

# ── Local modules ─────────────────────────────────────────────────────────
import sys
sys.path.insert(0, os.path.dirname(__file__))
from feature_engineering import HouseFeatureEngineer
from preprocessing import (
    fill_none_zero, build_preprocessor, get_column_lists, DROP_COLS
)
from evaluate import (
    compute_metrics, run_cross_validation,
    save_metrics, save_cv_results, print_comparison_table
)

# ── Reproducibility ───────────────────────────────────────────────────────
RANDOM_STATE = 42
np.random.seed(RANDOM_STATE)

# ── Paths ─────────────────────────────────────────────────────────────────
ROOT         = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET_DIR  = os.path.join(ROOT, "dataset")
OUTPUTS_DIR  = os.path.join(ROOT, "outputs")
MODELS_DIR   = os.path.join(ROOT, "models")

os.makedirs(OUTPUTS_DIR, exist_ok=True)
os.makedirs(MODELS_DIR,  exist_ok=True)

# ── Chart style ───────────────────────────────────────────────────────────
PALETTE = {
    "bg":       "#F5F0E8",
    "card":     "#FFFCF7",
    "primary":  "#795548",
    "espresso": "#3E2723",
    "gold":     "#C49A6C",
    "text":     "#292524",
    "muted":    "#78716C",
    "border":   "#E7DED1",
    "success":  "#52796F",
    "error":    "#B45353",
}

plt.rcParams.update({
    "figure.facecolor":  PALETTE["bg"],
    "axes.facecolor":    PALETTE["card"],
    "axes.edgecolor":    PALETTE["border"],
    "axes.labelcolor":   PALETTE["text"],
    "xtick.color":       PALETTE["muted"],
    "ytick.color":       PALETTE["muted"],
    "text.color":        PALETTE["text"],
    "grid.color":        PALETTE["border"],
    "grid.linewidth":    0.8,
    "font.family":       "sans-serif",
})

warnings.filterwarnings("ignore")


# ═══════════════════════════════════════════════════════════════════════════
# PHASE 1 — Load Data
# ═══════════════════════════════════════════════════════════════════════════

def load_data():
    print("\n" + "="*60)
    print("PHASE 1 — Loading Data")
    print("="*60)

    train_path = os.path.join(DATASET_DIR, "train.csv")
    test_path  = os.path.join(DATASET_DIR, "test.csv")

    train = pd.read_csv(train_path)
    test  = pd.read_csv(test_path)

    print(f"  train.csv : {train.shape[0]:,} rows × {train.shape[1]} columns")
    print(f"  test.csv  : {test.shape[0]:,} rows × {test.shape[1]} columns")
    print(f"  Target    : SalePrice  |  min=${train.SalePrice.min():,.0f}  "
          f"max=${train.SalePrice.max():,.0f}  "
          f"median=${train.SalePrice.median():,.0f}")
    return train, test


# ═══════════════════════════════════════════════════════════════════════════
# PHASE 2 — EDA Visualisations
# ═══════════════════════════════════════════════════════════════════════════

def run_eda(train: pd.DataFrame):
    print("\n" + "="*60)
    print("PHASE 2 — Exploratory Data Analysis")
    print("="*60)

    # ── Chart 1: SalePrice distribution ──────────────────────────────────
    fig, axes = plt.subplots(1, 2, figsize=(12, 5))
    fig.patch.set_facecolor(PALETTE["bg"])

    axes[0].hist(train["SalePrice"], bins=50, color=PALETTE["primary"],
                 edgecolor=PALETTE["card"], linewidth=0.5)
    axes[0].set_title("SalePrice Distribution", fontsize=14,
                       color=PALETTE["espresso"], fontweight="bold")
    axes[0].set_xlabel("Sale Price ($)")
    axes[0].set_ylabel("Count")
    axes[0].xaxis.set_major_formatter(
        plt.FuncFormatter(lambda x, _: f"${x/1e3:.0f}K"))

    axes[1].hist(np.log1p(train["SalePrice"]), bins=50,
                 color=PALETTE["gold"], edgecolor=PALETTE["card"], linewidth=0.5)
    axes[1].set_title("log(SalePrice) Distribution", fontsize=14,
                       color=PALETTE["espresso"], fontweight="bold")
    axes[1].set_xlabel("log(1 + SalePrice)")
    axes[1].set_ylabel("Count")

    skew_orig = train["SalePrice"].skew()
    skew_log  = np.log1p(train["SalePrice"]).skew()
    fig.suptitle(f"Skew: {skew_orig:.2f} → {skew_log:.2f} after log transform",
                 color=PALETTE["muted"], fontsize=11)
    plt.tight_layout()
    out = os.path.join(OUTPUTS_DIR, "house_price_distribution.png")
    plt.savefig(out, dpi=150, bbox_inches="tight")
    plt.close()
    print(f"  ✓ Saved house_price_distribution.png  "
          f"(skew {skew_orig:.2f} → {skew_log:.2f})")

    # ── Chart 2: Correlation heatmap ──────────────────────────────────────
    num_cols = train.select_dtypes(include=[np.number]).columns.tolist()
    corr = train[num_cols].corr()
    top20 = corr["SalePrice"].abs().sort_values(ascending=False).head(21).index
    corr_top = corr.loc[top20, top20]

    fig, ax = plt.subplots(figsize=(14, 12))
    fig.patch.set_facecolor(PALETTE["bg"])
    cmap = sns.diverging_palette(30, 220, s=60, l=50, as_cmap=True)
    sns.heatmap(corr_top, annot=True, fmt=".2f", cmap=cmap,
                linewidths=0.5, linecolor=PALETTE["border"],
                ax=ax, annot_kws={"size": 7})
    ax.set_title("Top 20 Feature Correlations with SalePrice",
                 fontsize=14, color=PALETTE["espresso"], fontweight="bold", pad=15)
    plt.tight_layout()
    out = os.path.join(OUTPUTS_DIR, "correlation_heatmap.png")
    plt.savefig(out, dpi=150, bbox_inches="tight")
    plt.close()
    print("  ✓ Saved correlation_heatmap.png")

    # ── Chart 3: GrLivArea vs SalePrice scatter ───────────────────────────
    fig, ax = plt.subplots(figsize=(9, 6))
    fig.patch.set_facecolor(PALETTE["bg"])
    sc = ax.scatter(train["GrLivArea"], train["SalePrice"],
                    alpha=0.4, s=15, c=train["OverallQual"],
                    cmap="YlOrBr", edgecolors="none")
    plt.colorbar(sc, ax=ax, label="Overall Quality")
    ax.set_xlabel("Above-Grade Living Area (sq ft)")
    ax.set_ylabel("Sale Price ($)")
    ax.yaxis.set_major_formatter(
        plt.FuncFormatter(lambda y, _: f"${y/1e3:.0f}K"))
    ax.set_title("Living Area vs Sale Price\n(coloured by Overall Quality)",
                 fontsize=13, color=PALETTE["espresso"], fontweight="bold")
    ax.axvline(4000, color=PALETTE["error"], linestyle="--",
               linewidth=1.2, label="Outlier threshold (4000 sqft, low price)")
    ax.legend(fontsize=9)
    ax.grid(True, alpha=0.4)
    plt.tight_layout()
    out = os.path.join(OUTPUTS_DIR, "grlivarea_vs_saleprice.png")
    plt.savefig(out, dpi=150, bbox_inches="tight")
    plt.close()
    print("  ✓ Saved grlivarea_vs_saleprice.png")

    # ── Chart 4: OverallQual box plot ─────────────────────────────────────
    fig, ax = plt.subplots(figsize=(11, 6))
    fig.patch.set_facecolor(PALETTE["bg"])
    qual_groups = [train.loc[train["OverallQual"]==q, "SalePrice"].values
                   for q in sorted(train["OverallQual"].unique())]
    bp = ax.boxplot(qual_groups, patch_artist=True,
                    medianprops={"color": PALETTE["gold"], "linewidth": 2},
                    whiskerprops={"color": PALETTE["muted"]},
                    capprops={"color": PALETTE["muted"]},
                    flierprops={"marker": "o", "markersize": 3,
                                "alpha": 0.4, "color": PALETTE["muted"]})
    colors = plt.cm.YlOrBr(np.linspace(0.2, 0.9, len(bp["boxes"])))
    for patch, color in zip(bp["boxes"], colors):
        patch.set_facecolor(color)
    ax.set_xticklabels(sorted(train["OverallQual"].unique()))
    ax.set_xlabel("Overall Quality (1=Poor → 10=Excellent)")
    ax.set_ylabel("Sale Price ($)")
    ax.yaxis.set_major_formatter(
        plt.FuncFormatter(lambda y, _: f"${y/1e3:.0f}K"))
    ax.set_title("Overall Quality vs Sale Price",
                 fontsize=13, color=PALETTE["espresso"], fontweight="bold")
    ax.grid(True, axis="y", alpha=0.4)
    plt.tight_layout()
    out = os.path.join(OUTPUTS_DIR, "overallqual_vs_saleprice.png")
    plt.savefig(out, dpi=150, bbox_inches="tight")
    plt.close()
    print("  ✓ Saved overallqual_vs_saleprice.png")

    # ── Chart 5: YearBuilt vs SalePrice ──────────────────────────────────
    fig, ax = plt.subplots(figsize=(11, 6))
    fig.patch.set_facecolor(PALETTE["bg"])
    decade_means = train.groupby(train["YearBuilt"] // 10 * 10)["SalePrice"].median()
    ax.bar(decade_means.index, decade_means.values, width=8,
           color=PALETTE["primary"], edgecolor=PALETTE["card"], linewidth=0.5)
    ax.scatter(train["YearBuilt"], train["SalePrice"],
               alpha=0.08, s=5, color=PALETTE["espresso"])
    ax.set_xlabel("Year Built")
    ax.set_ylabel("Sale Price ($)")
    ax.yaxis.set_major_formatter(
        plt.FuncFormatter(lambda y, _: f"${y/1e3:.0f}K"))
    ax.set_title("Year Built vs Sale Price (bars = decade median)",
                 fontsize=13, color=PALETTE["espresso"], fontweight="bold")
    ax.grid(True, axis="y", alpha=0.4)
    plt.tight_layout()
    out = os.path.join(OUTPUTS_DIR, "yearbuilt_vs_saleprice.png")
    plt.savefig(out, dpi=150, bbox_inches="tight")
    plt.close()
    print("  ✓ Saved yearbuilt_vs_saleprice.png")

    # ── Chart 6: Missing values ───────────────────────────────────────────
    missing = train.isnull().sum()
    missing = missing[missing > 0].sort_values(ascending=False).head(25)
    fig, ax = plt.subplots(figsize=(10, 7))
    fig.patch.set_facecolor(PALETTE["bg"])
    bars = ax.barh(missing.index, missing.values / len(train) * 100,
                   color=PALETTE["gold"], edgecolor=PALETTE["card"], linewidth=0.5)
    ax.set_xlabel("Missing Values (%)")
    ax.set_title("Top 25 Columns with Missing Values",
                 fontsize=13, color=PALETTE["espresso"], fontweight="bold")
    for bar, val in zip(bars, missing.values):
        ax.text(bar.get_width() + 0.3, bar.get_y() + bar.get_height()/2,
                f"{val}", va="center", fontsize=8, color=PALETTE["muted"])
    ax.grid(True, axis="x", alpha=0.4)
    plt.tight_layout()
    out = os.path.join(OUTPUTS_DIR, "missing_values.png")
    plt.savefig(out, dpi=150, bbox_inches="tight")
    plt.close()
    print("  ✓ Saved missing_values.png")

    print(f"\n  Missing value summary: {train.isnull().sum().sum()} total NaNs across "
          f"{(train.isnull().sum() > 0).sum()} columns")
    print(f"  Duplicates in train: {train.duplicated().sum()}")


# ═══════════════════════════════════════════════════════════════════════════
# PHASE 3 — Outlier Removal & Preprocessing
# ═══════════════════════════════════════════════════════════════════════════

def remove_outliers(train: pd.DataFrame) -> pd.DataFrame:
    """
    Remove statistically justified outliers from training data only.

    Outliers removed:
      GrLivArea > 4000 AND SalePrice < 300,000
        — The data_description.txt and Kaggle forum notes mention two
          partial sales with huge living area but very low price.
          These are genuinely anomalous (not luxury — just partial sales).
          Keeping them would teach the model that big houses can be cheap,
          hurting predictions for normal large houses.

    We NEVER remove outliers from the test set (we don't know the truth).
    """
    before = len(train)
    mask = ~((train["GrLivArea"] > 4000) & (train["SalePrice"] < 300_000))
    train = train[mask].copy()
    print(f"\n  Outlier removal: {before - len(train)} rows removed "
          f"(GrLivArea>4000 & SalePrice<300k)")
    return train


# ═══════════════════════════════════════════════════════════════════════════
# PHASE 4+5 — Build Full Pipeline
# ═══════════════════════════════════════════════════════════════════════════

def build_full_pipeline(categorical_cols, numeric_cols, model, model_name):
    """
    Assemble the complete sklearn Pipeline:
      1. HouseFeatureEngineer  — adds 9 new features
      2. FunctionTransformer   — fills "None"/0 for no-facility NAs
      3. Drop Id/Utilities     — via ColumnTransformer's remainder='drop'
      4. ColumnTransformer     — impute + encode + scale
      5. TransformedTargetRegressor — log1p(y) during fit, expm1 on predict

    Parameters
    ----------
    categorical_cols : list of str
    numeric_cols     : list of str
    model            : sklearn estimator
    model_name       : str

    Returns
    -------
    sklearn Pipeline (unfitted)
    """
    preprocessor = build_preprocessor(categorical_cols, numeric_cols)

    base_pipeline = Pipeline(steps=[
        ("feature_eng",   HouseFeatureEngineer()),
        ("fill_none_zero", FunctionTransformer(fill_none_zero)),
        ("preprocessor",  preprocessor),
    ])

    # Wrap with log-target transformer
    wrapped_model = TransformedTargetRegressor(
        regressor=model,
        func=np.log1p,
        inverse_func=np.expm1,
    )

    full_pipeline = Pipeline(steps=[
        ("feature_eng",    HouseFeatureEngineer()),
        ("fill_none_zero", FunctionTransformer(fill_none_zero, validate=False)),
        ("preprocessor",   preprocessor),
        ("model",          wrapped_model),
    ])

    return full_pipeline


# ═══════════════════════════════════════════════════════════════════════════
# PHASE 6+7 — Train & Evaluate All Models
# ═══════════════════════════════════════════════════════════════════════════

def train_and_evaluate(X_train, X_val, y_train, y_val,
                       categorical_cols, numeric_cols):
    print("\n" + "="*60)
    print("PHASE 6+7 — Training & Evaluating 4 Models")
    print("="*60)

    models_config = [
        ("Linear Regression", LinearRegression()),
        ("Ridge",             Ridge(alpha=10.0, random_state=RANDOM_STATE)),
        ("Decision Tree",     DecisionTreeRegressor(
                                  max_depth=8, random_state=RANDOM_STATE)),
        ("Random Forest",     RandomForestRegressor(
                                  n_estimators=200, random_state=RANDOM_STATE,
                                  n_jobs=-1)),
    ]

    all_metrics   = []
    all_cv        = []
    trained_pipes = {}

    for name, estimator in models_config:
        print(f"\n  ── Training: {name}")
        pipe = build_full_pipeline(categorical_cols, numeric_cols,
                                   estimator, name)
        pipe.fit(X_train, y_train)

        y_pred = pipe.predict(X_val)
        m = compute_metrics(y_val, y_pred, name)
        all_metrics.append(m)
        print(f"     MAE=${m['MAE']:>10,.0f}  RMSE=${m['RMSE']:>10,.0f}  R²={m['R2']:.4f}")

        # 5-fold CV on training data
        cv_res = run_cross_validation(pipe, X_train, y_train, name, cv=5)
        all_cv.append(cv_res)
        print(f"     5-fold CV RMSE: ${cv_res['RMSE_mean']:,.0f} ± ${cv_res['RMSE_std']:,.0f}")

        trained_pipes[name] = pipe

    return trained_pipes, all_metrics, all_cv


# ═══════════════════════════════════════════════════════════════════════════
# PHASE 8 — Hyperparameter Tuning
# ═══════════════════════════════════════════════════════════════════════════

def tune_models(X_train, y_train, categorical_cols, numeric_cols,
                trained_pipes, all_metrics):
    print("\n" + "="*60)
    print("PHASE 8 — Hyperparameter Tuning")
    print("="*60)

    # Sort by RMSE to find the top 2 candidates
    sorted_metrics = sorted(all_metrics, key=lambda m: m["RMSE"])
    top_two = [m["model"] for m in sorted_metrics[:2]]
    print(f"  Top 2 candidates to tune: {top_two}")

    tuned_pipes = dict(trained_pipes)  # copy untuned pipelines in

    # ── Ridge tuning ─────────────────────────────────────────────────────
    if "Ridge" in top_two:
        print("\n  Tuning Ridge (alpha search)...")
        ridge_base = build_full_pipeline(
            categorical_cols, numeric_cols,
            Ridge(random_state=RANDOM_STATE), "Ridge"
        )
        param_dist = {"model__regressor__alpha": [0.01, 0.1, 1, 5, 10, 50, 100, 500]}
        search = RandomizedSearchCV(
            ridge_base, param_dist, n_iter=8, cv=5,
            scoring="neg_root_mean_squared_error",
            random_state=RANDOM_STATE, n_jobs=-1, verbose=0
        )
        search.fit(X_train, y_train)
        best_alpha = search.best_params_["model__regressor__alpha"]
        print(f"     Best alpha = {best_alpha}  "
              f"(CV RMSE=${-search.best_score_:,.0f})")
        tuned_pipes["Ridge"] = search.best_estimator_

    # ── Random Forest tuning ──────────────────────────────────────────────
    if "Random Forest" in top_two:
        print("\n  Tuning Random Forest (RandomizedSearchCV, n_iter=20)...")
        rf_base = build_full_pipeline(
            categorical_cols, numeric_cols,
            RandomForestRegressor(random_state=RANDOM_STATE, n_jobs=-1),
            "Random Forest"
        )
        param_dist = {
            "model__regressor__n_estimators":   randint(100, 500),
            "model__regressor__max_depth":      [None, 10, 15, 20, 25],
            "model__regressor__min_samples_split": randint(2, 10),
            "model__regressor__min_samples_leaf":  randint(1, 5),
            "model__regressor__max_features":   ["sqrt", "log2", 0.5, 0.7],
        }
        search_rf = RandomizedSearchCV(
            rf_base, param_dist, n_iter=20, cv=5,
            scoring="neg_root_mean_squared_error",
            random_state=RANDOM_STATE, n_jobs=-1, verbose=0
        )
        search_rf.fit(X_train, y_train)
        print(f"     Best params: {search_rf.best_params_}")
        print(f"     Best CV RMSE: ${-search_rf.best_score_:,.0f}")
        tuned_pipes["Random Forest"] = search_rf.best_estimator_

    # ── Decision Tree tuning ──────────────────────────────────────────────
    if "Decision Tree" in top_two:
        print("\n  Tuning Decision Tree...")
        dt_base = build_full_pipeline(
            categorical_cols, numeric_cols,
            DecisionTreeRegressor(random_state=RANDOM_STATE),
            "Decision Tree"
        )
        param_dist = {
            "model__regressor__max_depth":         [3, 5, 7, 9, 11, None],
            "model__regressor__min_samples_split":  randint(2, 20),
            "model__regressor__min_samples_leaf":   randint(1, 10),
        }
        search_dt = RandomizedSearchCV(
            dt_base, param_dist, n_iter=15, cv=5,
            scoring="neg_root_mean_squared_error",
            random_state=RANDOM_STATE, n_jobs=-1, verbose=0
        )
        search_dt.fit(X_train, y_train)
        print(f"     Best CV RMSE: ${-search_dt.best_score_:,.0f}")
        tuned_pipes["Decision Tree"] = search_dt.best_estimator_

    return tuned_pipes


# ═══════════════════════════════════════════════════════════════════════════
# PHASE 9 — Visualisations (post-training)
# ═══════════════════════════════════════════════════════════════════════════

def save_post_training_charts(best_name, best_pipe,
                               X_val, y_val, all_metrics, all_cv,
                               tuned_metrics):
    print("\n" + "="*60)
    print("PHASE 9 — Saving Post-Training Charts")
    print("="*60)

    y_pred = best_pipe.predict(X_val)
    residuals = y_val - y_pred

    # ── Chart: Actual vs Predicted ────────────────────────────────────────
    fig, ax = plt.subplots(figsize=(8, 8))
    fig.patch.set_facecolor(PALETTE["bg"])
    ax.scatter(y_val, y_pred, alpha=0.4, s=20,
               color=PALETTE["primary"], edgecolors="none", label="Houses")
    lims = [min(y_val.min(), y_pred.min()) * 0.95,
            max(y_val.max(), y_pred.max()) * 1.05]
    ax.plot(lims, lims, "--", color=PALETTE["gold"],
            linewidth=1.5, label="Perfect prediction")
    ax.set_xlabel("Actual Sale Price ($)")
    ax.set_ylabel("Predicted Sale Price ($)")
    ax.xaxis.set_major_formatter(plt.FuncFormatter(lambda x, _: f"${x/1e3:.0f}K"))
    ax.yaxis.set_major_formatter(plt.FuncFormatter(lambda y, _: f"${y/1e3:.0f}K"))
    ax.set_title(f"Actual vs Predicted — {best_name}",
                 fontsize=13, color=PALETTE["espresso"], fontweight="bold")
    ax.legend(fontsize=10)
    ax.grid(True, alpha=0.4)
    plt.tight_layout()
    plt.savefig(os.path.join(OUTPUTS_DIR, "actual_vs_predicted.png"),
                dpi=150, bbox_inches="tight")
    plt.close()
    print("  ✓ Saved actual_vs_predicted.png")

    # ── Chart: Residual distribution ──────────────────────────────────────
    fig, axes = plt.subplots(1, 2, figsize=(13, 5))
    fig.patch.set_facecolor(PALETTE["bg"])
    axes[0].hist(residuals, bins=50, color=PALETTE["primary"],
                 edgecolor=PALETTE["card"], linewidth=0.5)
    axes[0].axvline(0, color=PALETTE["gold"], linewidth=1.5)
    axes[0].set_title("Residual Distribution",
                       fontsize=13, color=PALETTE["espresso"], fontweight="bold")
    axes[0].set_xlabel("Residual (Actual − Predicted) $")
    axes[0].xaxis.set_major_formatter(
        plt.FuncFormatter(lambda x, _: f"${x/1e3:.0f}K"))

    axes[1].scatter(y_pred, residuals, alpha=0.3, s=12,
                    color=PALETTE["primary"], edgecolors="none")
    axes[1].axhline(0, color=PALETTE["gold"], linewidth=1.5)
    axes[1].set_title("Residuals vs Predicted",
                       fontsize=13, color=PALETTE["espresso"], fontweight="bold")
    axes[1].set_xlabel("Predicted Sale Price ($)")
    axes[1].set_ylabel("Residual ($)")
    axes[1].xaxis.set_major_formatter(
        plt.FuncFormatter(lambda x, _: f"${x/1e3:.0f}K"))
    axes[1].yaxis.set_major_formatter(
        plt.FuncFormatter(lambda y, _: f"${y/1e3:.0f}K"))
    plt.tight_layout()
    plt.savefig(os.path.join(OUTPUTS_DIR, "residual_plot.png"),
                dpi=150, bbox_inches="tight")
    plt.close()
    print("  ✓ Saved residual_plot.png")

    # ── Chart: Feature Importance ─────────────────────────────────────────
    try:
        # Extract feature names from the pipeline's OHE step
        preprocessor = best_pipe.named_steps["preprocessor"]
        cat_transformer = preprocessor.named_transformers_["cat"]
        ohe = cat_transformer.named_steps["encoder"]
        cat_cols_fitted = preprocessor.transformers_[0][2]
        ohe_names = ohe.get_feature_names_out(cat_cols_fitted).tolist()
        num_names = preprocessor.transformers_[1][2]
        feature_names = ohe_names + list(num_names)

        rf_model = best_pipe.named_steps["model"].regressor_
        importances = rf_model.feature_importances_

        fi_df = pd.DataFrame({"feature": feature_names, "importance": importances})
        fi_df = fi_df.sort_values("importance", ascending=False).head(20)

        fig, ax = plt.subplots(figsize=(10, 8))
        fig.patch.set_facecolor(PALETTE["bg"])
        colors_fi = plt.cm.YlOrBr(np.linspace(0.3, 0.85, len(fi_df)))
        ax.barh(fi_df["feature"][::-1], fi_df["importance"][::-1],
                color=colors_fi[::-1], edgecolor=PALETTE["card"], linewidth=0.4)
        ax.set_xlabel("Feature Importance (Gini)")
        ax.set_title(f"Top 20 Feature Importances — {best_name}",
                     fontsize=13, color=PALETTE["espresso"], fontweight="bold")
        ax.grid(True, axis="x", alpha=0.4)
        plt.tight_layout()
        plt.savefig(os.path.join(OUTPUTS_DIR, "feature_importance.png"),
                    dpi=150, bbox_inches="tight")
        plt.close()
        print("  ✓ Saved feature_importance.png")

        # Save feature importance JSON for API
        fi_json = fi_df.to_dict(orient="records")
        with open(os.path.join(OUTPUTS_DIR, "feature_importance.json"), "w") as f:
            json.dump(fi_json, f, indent=2)
        print("  ✓ Saved feature_importance.json")

    except Exception as e:
        print(f"  ⚠ Feature importance chart skipped: {e}")

    # ── Chart: Model comparison ───────────────────────────────────────────
    names  = [m["model"] for m in tuned_metrics]
    rmses  = [m["RMSE"]  for m in tuned_metrics]
    maes   = [m["MAE"]   for m in tuned_metrics]
    r2s    = [m["R2"]    for m in tuned_metrics]

    fig, axes = plt.subplots(1, 3, figsize=(15, 5))
    fig.patch.set_facecolor(PALETTE["bg"])
    bar_colors = [PALETTE["gold"] if n == best_name else PALETTE["primary"]
                  for n in names]

    for ax, vals, label in zip(axes,
                                [rmses, maes, r2s],
                                ["RMSE ($)", "MAE ($)", "R²"]):
        bars = ax.bar(names, vals, color=bar_colors,
                      edgecolor=PALETTE["card"], linewidth=0.5)
        ax.set_title(label, fontsize=12,
                     color=PALETTE["espresso"], fontweight="bold")
        ax.set_xticklabels(names, rotation=15, ha="right", fontsize=9)
        if label != "R²":
            ax.yaxis.set_major_formatter(
                plt.FuncFormatter(lambda y, _: f"${y/1e3:.0f}K"))
        ax.grid(True, axis="y", alpha=0.4)
        for bar, val in zip(bars, vals):
            ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() * 1.01,
                    f"${val:,.0f}" if label != "R²" else f"{val:.4f}",
                    ha="center", va="bottom", fontsize=8,
                    color=PALETTE["text"])

    gold_patch = mpatches.Patch(color=PALETTE["gold"], label="Best model")
    fig.legend(handles=[gold_patch], loc="upper right", fontsize=10)
    fig.suptitle("Model Comparison (Validation Set)",
                 fontsize=14, color=PALETTE["espresso"], fontweight="bold")
    plt.tight_layout()
    plt.savefig(os.path.join(OUTPUTS_DIR, "model_comparison.png"),
                dpi=150, bbox_inches="tight")
    plt.close()
    print("  ✓ Saved model_comparison.png")

    # ── Chart: CV Results ─────────────────────────────────────────────────
    fig, ax = plt.subplots(figsize=(10, 6))
    fig.patch.set_facecolor(PALETTE["bg"])
    cv_names  = [r["model"]     for r in all_cv]
    cv_means  = [r["RMSE_mean"] for r in all_cv]
    cv_stds   = [r["RMSE_std"]  for r in all_cv]
    ax.bar(cv_names, cv_means,
           color=[PALETTE["gold"] if n == best_name else PALETTE["primary"]
                  for n in cv_names],
           edgecolor=PALETTE["card"], linewidth=0.5)
    ax.errorbar(cv_names, cv_means, yerr=cv_stds, fmt="none",
                capsize=5, color=PALETTE["espresso"], linewidth=1.5)
    ax.set_ylabel("CV RMSE ($)")
    ax.set_title("5-Fold Cross-Validation RMSE (mean ± std)",
                 fontsize=13, color=PALETTE["espresso"], fontweight="bold")
    ax.yaxis.set_major_formatter(
        plt.FuncFormatter(lambda y, _: f"${y/1e3:.0f}K"))
    ax.grid(True, axis="y", alpha=0.4)
    plt.tight_layout()
    plt.savefig(os.path.join(OUTPUTS_DIR, "cv_results.png"),
                dpi=150, bbox_inches="tight")
    plt.close()
    print("  ✓ Saved cv_results.png")


# ═══════════════════════════════════════════════════════════════════════════
# PHASE 10 — Save Model, Schema, Submission
# ═══════════════════════════════════════════════════════════════════════════

def save_model(best_pipe, best_name):
    path = os.path.join(MODELS_DIR, "best_model.pkl")
    joblib.dump(best_pipe, path, compress=3)
    size_mb = os.path.getsize(path) / 1e6
    print(f"\n  ✓ Saved best model: {path}  ({size_mb:.1f} MB)")
    print(f"    Model: {best_name}")


def export_schema(train: pd.DataFrame):
    """
    Export schema.json — tells the API and frontend:
      - which fields to expose
      - their type, min, max, median/mode, and allowed categories
    Only expose the ~20 most important/user-facing fields.
    """
    desc_path = os.path.join(DATASET_DIR, "data_description.txt")
    with open(desc_path, "r") as f:
        desc_text = f.read()

    # Fields we expose in the prediction form
    # (must be a subset of what the pipeline sees)
    exposed = {
        "OverallQual":  {"type": "int",   "label": "Overall Quality",        "min": 1,  "max": 10},
        "GrLivArea":    {"type": "int",   "label": "Above-Grade Living Area (sqft)", "min": 300, "max": 5000},
        "LotArea":      {"type": "int",   "label": "Lot Area (sqft)",         "min": 1300, "max": 215000},
        "BedroomAbvGr": {"type": "int",   "label": "Bedrooms Above Grade",    "min": 0,  "max": 8},
        "FullBath":     {"type": "int",   "label": "Full Bathrooms",          "min": 0,  "max": 4},
        "HalfBath":     {"type": "int",   "label": "Half Bathrooms",          "min": 0,  "max": 2},
        "TotRmsAbvGrd": {"type": "int",   "label": "Total Rooms Above Grade", "min": 2,  "max": 15},
        "YearBuilt":    {"type": "int",   "label": "Year Built",              "min": 1872,"max": 2010},
        "YearRemodAdd": {"type": "int",   "label": "Year Remodeled",          "min": 1950,"max": 2010},
        "GarageCars":   {"type": "float", "label": "Garage Capacity (cars)",  "min": 0,  "max": 4},
        "GarageArea":   {"type": "float", "label": "Garage Area (sqft)",      "min": 0,  "max": 1418},
        "TotalBsmtSF":  {"type": "float", "label": "Total Basement Area (sqft)", "min": 0, "max": 6110},
        "1stFlrSF":     {"type": "int",   "label": "1st Floor Area (sqft)",   "min": 334,"max": 4692},
        "2ndFlrSF":     {"type": "int",   "label": "2nd Floor Area (sqft)",   "min": 0,  "max": 2065},
        "OpenPorchSF":  {"type": "int",   "label": "Open Porch Area (sqft)",  "min": 0,  "max": 547},
        "Neighborhood": {"type": "cat",   "label": "Neighborhood"},
        "HouseStyle":   {"type": "cat",   "label": "House Style"},
        "BldgType":     {"type": "cat",   "label": "Building Type"},
        "KitchenQual":  {"type": "cat",   "label": "Kitchen Quality"},
        "ExterQual":    {"type": "cat",   "label": "Exterior Quality"},
        "CentralAir":   {"type": "cat",   "label": "Central Air Conditioning"},
        "Foundation":   {"type": "cat",   "label": "Foundation"},
        "MSSubClass":   {"type": "int",   "label": "Dwelling Type Code",      "min": 20, "max": 190},
    }

    schema = {}
    for col, meta in exposed.items():
        entry = dict(meta)
        if col in train.columns:
            if meta["type"] in ("int", "float"):
                entry["median"]  = round(float(train[col].median()), 2)
                entry["min"]     = round(float(train[col].min()), 2)
                entry["max"]     = round(float(train[col].max()), 2)
            else:
                entry["categories"] = sorted(train[col].dropna().unique().tolist())
                entry["mode"]        = str(train[col].mode()[0])
        schema[col] = entry

    path = os.path.join(OUTPUTS_DIR, "schema.json")
    with open(path, "w") as f:
        json.dump(schema, f, indent=2)
    print(f"  ✓ Saved {path}  ({len(schema)} exposed fields)")
    return schema


def save_training_medians(train: pd.DataFrame):
    """
    Save column medians/modes from training data.
    The API uses these to fill any missing fields before calling predict().
    """
    num_cols = train.select_dtypes(include=[np.number]).columns.tolist()
    cat_cols = train.select_dtypes(include=["object"]).columns.tolist()

    defaults = {}
    for c in num_cols:
        if c != "SalePrice":
            defaults[c] = float(train[c].median())
    for c in cat_cols:
        defaults[c] = str(train[c].mode()[0]) if not train[c].mode().empty else "None"

    path = os.path.join(OUTPUTS_DIR, "training_defaults.json")
    with open(path, "w") as f:
        json.dump(defaults, f, indent=2)
    print(f"  ✓ Saved {path}")
    return defaults


def generate_submission(best_pipe, test: pd.DataFrame):
    preds = best_pipe.predict(test)
    sample = pd.read_csv(os.path.join(DATASET_DIR, "sample_submission.csv"))
    submission = pd.DataFrame({
        "Id":        test["Id"].values,
        "SalePrice": preds,
    })
    # Ensure row order matches sample_submission
    submission = submission.set_index("Id").reindex(sample["Id"]).reset_index()
    out = os.path.join(ROOT, "submission.csv")
    submission.to_csv(out, index=False)
    print(f"\n  ✓ Saved submission.csv  ({len(submission)} rows)")
    print(f"    Predicted median: ${submission['SalePrice'].median():,.0f}")
    print(f"    Format matches sample_submission: "
          f"{list(submission.columns) == ['Id','SalePrice']}")


def save_predictions_sample(best_pipe, X_val, y_val):
    """Save a sample of actual vs predicted for the API /api/actual-vs-predicted."""
    y_pred = best_pipe.predict(X_val)
    sample_df = pd.DataFrame({
        "actual":    y_val.values[:100],
        "predicted": y_pred[:100],
    })
    path = os.path.join(OUTPUTS_DIR, "predictions_sample.json")
    sample_df.to_json(path, orient="records", indent=2)
    print(f"  ✓ Saved predictions_sample.json  (100 val samples)")


def save_residuals(best_pipe, X_val, y_val):
    """Save residual data for the API /api/residuals endpoint."""
    y_pred = best_pipe.predict(X_val)
    residuals = (np.array(y_val) - np.array(y_pred)).tolist()
    predicted  = y_pred.tolist()
    path = os.path.join(OUTPUTS_DIR, "residuals.json")
    with open(path, "w") as f:
        json.dump({"residuals": residuals, "predicted": predicted}, f, indent=2)
    print(f"  ✓ Saved residuals.json")


# ═══════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════

def main():
    print("\n" + "█"*60)
    print("  HOMESCAPE AI — Training Pipeline")
    print("█"*60)

    # ── Load ──────────────────────────────────────────────────────────────
    train, test = load_data()

    # ── EDA charts ────────────────────────────────────────────────────────
    run_eda(train)

    # ── Outlier removal ───────────────────────────────────────────────────
    train = remove_outliers(train)

    # ── Split ─────────────────────────────────────────────────────────────
    print("\n" + "="*60)
    print("PHASE 5 — Train/Validation Split (80/20)")
    print("="*60)
    X = train.drop(columns=["SalePrice"])
    y = train["SalePrice"]
    X_train, X_val, y_train, y_val = train_test_split(
        X, y, test_size=0.2, random_state=RANDOM_STATE
    )
    print(f"  X_train: {X_train.shape}  |  X_val: {X_val.shape}")

    # ── Determine column types (after feature engineering) ────────────────
    # We need to run feature_eng + fill_none_zero to get the final col list
    fe = HouseFeatureEngineer()
    from preprocessing import fill_none_zero as fnz
    X_train_eng = fnz(fe.transform(X_train))
    X_train_eng = X_train_eng.drop(
        columns=[c for c in ["Id", "Utilities", "SalePrice"] if c in X_train_eng.columns],
        errors="ignore"
    )
    categorical_cols, numeric_cols = get_column_lists(X_train_eng)
    print(f"  Categorical columns: {len(categorical_cols)}")
    print(f"  Numeric columns:     {len(numeric_cols)}")

    # ── Train all 4 models ────────────────────────────────────────────────
    trained_pipes, all_metrics, all_cv = train_and_evaluate(
        X_train, X_val, y_train, y_val, categorical_cols, numeric_cols
    )

    print_comparison_table(all_metrics, min(all_metrics, key=lambda m: m["RMSE"])["model"])

    # ── Tune top candidates ───────────────────────────────────────────────
    tuned_pipes = tune_models(X_train, y_train, categorical_cols, numeric_cols,
                              trained_pipes, all_metrics)

    # ── Re-evaluate tuned models ──────────────────────────────────────────
    print("\n" + "="*60)
    print("TUNED MODEL EVALUATION")
    print("="*60)
    tuned_metrics = []
    tuned_cv      = []
    for name, pipe in tuned_pipes.items():
        y_pred = pipe.predict(X_val)
        m = compute_metrics(y_val, y_pred, name)
        tuned_metrics.append(m)
        cv_r = run_cross_validation(pipe, X_train, y_train, name, cv=5)
        tuned_cv.append(cv_r)
        print(f"  {name:<22} MAE=${m['MAE']:>9,.0f}  RMSE=${m['RMSE']:>9,.0f}  R²={m['R2']:.4f}")

    # ── Pick best model ───────────────────────────────────────────────────
    best_metric  = min(tuned_metrics, key=lambda m: m["RMSE"])
    best_name    = best_metric["model"]
    best_pipe    = tuned_pipes[best_name]

    print(f"\n  🏆 Best model: {best_name}  (RMSE=${best_metric['RMSE']:,.0f})")

    # ── Save everything ───────────────────────────────────────────────────
    save_post_training_charts(best_name, best_pipe,
                               X_val, y_val, all_metrics, all_cv, tuned_metrics)
    save_metrics(tuned_metrics, best_name)
    save_cv_results(tuned_cv)
    save_model(best_pipe, best_name)
    export_schema(train)
    save_training_medians(train)
    generate_submission(best_pipe, test)
    save_predictions_sample(best_pipe, X_val, y_val)
    save_residuals(best_pipe, X_val, y_val)

    print("\n" + "█"*60)
    print("  ✓ TRAINING COMPLETE — All outputs saved to outputs/")
    print("█"*60 + "\n")


if __name__ == "__main__":
    main()
