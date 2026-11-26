# 🏠 HOMESCAPE AI — House Price Prediction Using Machine Learning

> **"Intelligent Property Valuation, Powered by Machine Learning."**  
> *Discover the True Value of Every Home.*

[![Python](https://img.shields.io/badge/Python-3.10+-blue?logo=python)](https://www.python.org/)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-1.4-orange?logo=scikit-learn)](https://scikit-learn.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.109-green?logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-blue?logo=react)](https://react.dev/)
[![Kaggle](https://img.shields.io/badge/Kaggle-House%20Prices-20BEFF?logo=kaggle)](https://www.kaggle.com/competitions/house-prices-advanced-regression-techniques)

---

## 📋 Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Objectives](#3-objectives)
4. [Dataset](#4-dataset)
5. [Tech Stack](#5-tech-stack)
6. [Project Structure](#6-project-structure)
7. [Exploratory Data Analysis](#7-exploratory-data-analysis)
8. [Preprocessing](#8-preprocessing)
9. [Feature Engineering](#9-feature-engineering)
10. [Algorithms Used](#10-algorithms-used)
11. [Evaluation Metrics](#11-evaluation-metrics)
12. [Model Comparison Results](#12-model-comparison-results)
13. [Visualizations](#13-visualizations)
14. [Installation](#14-installation)
15. [How to Run (ML Pipeline)](#15-how-to-run-ml-pipeline)
16. [How to Run the Website](#16-how-to-run-the-website)
17. [Kaggle Submission](#17-kaggle-submission)
18. [Limitations](#18-limitations)
19. [Future Improvements](#19-future-improvements)
20. [Conclusion](#20-conclusion)
21. [License & Credits](#21-license--credits)

---

## 1. Project Overview

HOMESCAPE AI is a complete, interview-ready machine learning project that predicts house sale prices using the **Ames, Iowa Housing Dataset**. It demonstrates the full ML pipeline — from raw data loading and EDA through preprocessing, feature engineering, model training, hyperparameter tuning, and evaluation — served via a **FastAPI** backend and visualized in a **React + Tailwind CSS** web application.

**Key highlights:**
- 4 regression models trained and compared with real metrics (no hardcoded numbers)
- Full sklearn `Pipeline` with `ColumnTransformer` and custom `TransformerMixin`
- `log1p(SalePrice)` via `TransformedTargetRegressor` to handle price skew
- 10 REST API endpoints, including a "What-If" renovation simulator
- Live SVG house blueprint that updates as you fill the form
- Valuation Certificate with count-up animation and PDF print

---

## 2. Problem Statement

Accurate property valuation is critical for buyers, sellers, lenders, and investors. Traditional appraisals are slow and expensive. This project uses **supervised regression** to predict `SalePrice` from 79 property attributes, enabling instant data-driven estimates.

---

## 3. Objectives

- Build a reproducible ML pipeline with no data leakage
- Compare 4 regression algorithms on equal footing
- Export real metrics and predictions to JSON files consumed by the UI
- Create a production-style web app with responsive design and accessibility
- Provide a learning resource for students new to ML and web development

---

## 4. Dataset

| Property | Value |
|----------|-------|
| **Source** | Kaggle — House Prices: Advanced Regression Techniques |
| **Author** | Dean De Cock (originally published in JSTA, 2011) |
| **Training rows** | 1,460 |
| **Test rows** | 1,459 |
| **Raw features** | 79 |
| **Target** | `SalePrice` (USD) |
| **Location** | Ames, Iowa, USA |
| **Time period** | 2006 – 2010 |

> ⚠️ **Note:** Prices reflect Ames, Iowa market conditions 2006–2010. These are **not** current market valuations and should not be used for real appraisals.

The dataset is **not** included in this repository (Kaggle redistribution is not permitted). See [Section 17](#17-kaggle-submission) for download instructions.

---

## 5. Tech Stack

| Layer | Technology |
|-------|-----------|
| **ML Core** | Python 3.10+, Pandas, NumPy, scikit-learn, Joblib, SciPy |
| **Visualization** | Matplotlib, Seaborn |
| **Backend API** | FastAPI, Uvicorn, Pydantic |
| **Frontend** | React 18, Vite, Tailwind CSS, Recharts, Framer Motion, Lucide React |
| **Fonts** | Fraunces (serif), Inter (sans), JetBrains Mono |
| **Optional** | Streamlit (fallback demo) |

---

## 6. Project Structure

```
House price prediction/
├── dataset/                    # Raw data (not committed — see Section 17)
│   ├── train.csv
│   ├── test.csv
│   ├── data_description.txt
│   └── sample_submission.csv
├── notebooks/
│   └── house_price_prediction.ipynb
├── src/
│   ├── feature_engineering.py  # Custom HouseFeatureEngineer transformer
│   ├── preprocessing.py        # ColumnTransformer builder + fill_none_zero
│   ├── train.py                # Main training script (all 10 phases)
│   ├── evaluate.py             # Metrics computation + JSON export
│   └── predict.py              # Load model, predict for a sample house
├── models/
│   └── best_model.pkl          # Full sklearn Pipeline (not committed)
├── outputs/
│   ├── *.png                   # EDA + evaluation charts
│   ├── metrics.json            # MAE, RMSE, R² for all models
│   ├── cv_results.json         # 5-fold CV scores
│   ├── feature_importance.json # Permutation feature importances
│   ├── predictions_sample.json # 100 actual vs predicted samples
│   ├── residuals.json          # Residuals for the scatter plot
│   ├── schema.json             # Form field definitions (types, ranges, categories)
│   └── training_defaults.json  # Training medians/modes for API fallback
├── backend/
│   ├── __init__.py
│   ├── main.py                 # FastAPI app with 10 endpoints
│   ├── schemas.py              # Pydantic request/response models
│   └── requirements.txt
├── frontend/                   # Vite + React app
│   ├── src/
│   │   ├── components/         # Navbar, Footer, HouseBlueprint, ValuationCertificate, WhatIfPanel, Charts
│   │   ├── pages/              # Landing, Predict, Insights, About, Contact
│   │   ├── hooks/              # useApi, usePredictionHistory
│   │   └── lib/api.js          # Axios API client
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── app.py                      # Optional Streamlit fallback
├── requirements.txt            # Python dependencies
├── .gitignore
├── submission.csv              # Kaggle submission (not committed)
└── README.md
```

---

## 7. Exploratory Data Analysis

**Key findings:**
- `SalePrice` is right-skewed (skewness ≈ 1.88). `log1p` transform reduces this to ≈ 0.12.
- `OverallQual` and `GrLivArea` have the highest correlation with `SalePrice` (0.79 and 0.71).
- 19 columns have missing values; most NaNs in garage/basement/pool columns mean "no such feature" per `data_description.txt`.
- 2 extreme outliers (GrLivArea > 4000, SalePrice < $300K) removed — documented partial sales.
- No duplicate rows.

**Charts saved to `outputs/`:**
| File | Description |
|------|-------------|
| `house_price_distribution.png` | SalePrice histogram (original + log scale) |
| `correlation_heatmap.png` | Top 20 feature correlations |
| `grlivarea_vs_saleprice.png` | Living area scatter, coloured by quality |
| `overallqual_vs_saleprice.png` | Box plots by quality score |
| `yearbuilt_vs_saleprice.png` | Decade median bar chart |
| `missing_values.png` | Top 25 missing-value columns |

---

## 8. Preprocessing

Handled inside a full `sklearn Pipeline + ColumnTransformer`:

1. **NA → "None"/0** for facility columns (Alley, Bsmt*, Garage*, PoolQC, Fence, FireplaceQu, MasVnrType/Area) — these mean "no such feature", not missing data.
2. **Median imputation** for remaining numeric columns.
3. **Most-frequent imputation** for remaining categorical columns.
4. **OneHotEncoder** (handle_unknown='ignore') for all categorical features.
5. **StandardScaler** for all numeric features.
6. **Drop** `Id` (row identifier) and `Utilities` (near-constant column).

The pipeline is **fitted only on training data**. The same fitted object transforms validation and test sets — preventing data leakage.

---

## 9. Feature Engineering

Implemented as a custom `HouseFeatureEngineer(BaseEstimator, TransformerMixin)` inserted at the top of the Pipeline so it applies to all data consistently.

| Feature | Formula | Why It Helps |
|---------|---------|-------------|
| `HouseAge` | `YrSold - YearBuilt` | Newer homes command premiums |
| `RemodelAge` | `YrSold - YearRemodAdd` | Recent remodels retain value |
| `TotalBathrooms` | `FullBath + 0.5×HalfBath + BsmtFullBath + 0.5×BsmtHalfBath` | Buyers care about total baths |
| `TotalLivingArea` | `GrLivArea + TotalBsmtSF` | True usable living space |
| `TotalPorchArea` | Sum of all 5 porch columns | Outdoor space signal |
| `TotalSF` | `1stFlrSF + 2ndFlrSF + TotalBsmtSF` | Full footprint, no double-count |
| `HasGarage` | `1 if GarageArea > 0` | Binary signal |
| `HasPool` | `1 if PoolArea > 0` | Binary signal |
| `IsRemodeled` | `1 if YearRemodAdd ≠ YearBuilt` | Binary signal |

---

## 10. Algorithms Used

| Model | Type | Key Hyperparameters |
|-------|------|---------------------|
| **Linear Regression** | Linear | — |
| **Ridge Regression** | Regularised linear | `alpha` (searched: 0.01–500) |
| **Decision Tree** | Non-linear | `max_depth`, `min_samples_split/leaf` |
| **Random Forest** | Ensemble | `n_estimators`, `max_depth`, `max_features`, etc. |

All wrapped in `TransformedTargetRegressor(func=np.log1p, inverse_func=np.expm1)` so training is done on `log(SalePrice)` and predictions are automatically converted back to dollars.

---

## 12. Model Comparison Results

> Results from actual training run on the Ames housing dataset.
> All metrics evaluated on the held-out 20% validation set (292 houses).

| Model | MAE | RMSE | R² |
|-------|-----|------|----|
| Linear Regression | $15,474 | $21,886 | 0.9133 |
| **Ridge** ⬅ Best | **$14,562** | **$20,179** | **0.9263** |
| Decision Tree | $26,205 | $38,567 | 0.7307 |
| Random Forest | $16,607 | $24,018 | 0.8956 |

**Winner: Ridge Regression** — `alpha=10`, RMSE=$20,179, R²=0.9263.

**5-Fold CV (Ridge):** RMSE = $20,434 ± $2,292

---

## 11. Evaluation Metrics

| Metric | Formula | Plain English |
|--------|---------|---------------|
| **MAE** | mean\|actual − predicted\| | Average dollar error |
| **MSE** | mean(actual − predicted)² | Penalises large errors more |
| **RMSE** | √MSE | Same units as SalePrice (dollars) |
| **R²** | 1 − SS_res/SS_tot | Fraction of variance explained (1 = perfect) |

---

## 13. Visualizations

| File | Description |
|------|-------------|
| `actual_vs_predicted.png` | Scatter: actual on X, predicted on Y, gold diagonal = perfect |
| `residual_plot.png` | Residual histogram + residuals vs predicted scatter |
| `feature_importance.png` | Top 20 permutation feature importances |
| `model_comparison.png` | Bar chart: all 4 models on MAE, RMSE, R² |
| `cv_results.png` | 5-fold CV RMSE with error bars |

---

## 14. Installation

### Prerequisites
- Python 3.10+
- Node.js 18+

### Python Setup

```bash
# Clone or download the repository
git clone https://github.com/YOUR_USERNAME/homescape-ai.git
cd "House price prediction"

# Create and activate virtual environment
python -m venv venv

# Windows:
.\venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt
```

### Download the Dataset (required)

```bash
# Option A: Kaggle CLI
pip install kaggle
# Place kaggle.json in ~/.kaggle/ (Windows: C:\Users\USERNAME\.kaggle\)
kaggle competitions download -c house-prices-advanced-regression-techniques
# Unzip into dataset/ folder

# Option B: Manual download
# Go to: https://www.kaggle.com/competitions/house-prices-advanced-regression-techniques/data
# Download all files → place in dataset/
```

### Frontend Setup

```bash
cd frontend
npm install
```

---

## 15. How to Run (ML Pipeline)

```bash
# From project root, with venv active:

# Train all models, evaluate, save outputs
python src/train.py

# Run a prediction on a sample house
python src/predict.py

# Output: models/best_model.pkl, outputs/*.json, outputs/*.png, submission.csv
```

---

## 16. How to Run the Website

### Start the Backend (FastAPI)

```bash
# From project root, with venv active:
uvicorn backend.main:app --reload --port 8000

# API docs available at:
#   http://localhost:8000/docs    (Swagger UI)
#   http://localhost:8000/redoc  (ReDoc)
```

### Start the Frontend (React)

```bash
# In a separate terminal:
cd frontend
npm run dev

# Open: http://localhost:5173
```

### Optional: Streamlit Fallback

```bash
# After backend is working:
streamlit run app.py
# Open: http://localhost:8501
```

---

## 17. Kaggle Submission

```bash
# submission.csv is auto-generated by train.py
# Format: Id, SalePrice (matches sample_submission.csv)

# To submit:
# 1. Go to https://www.kaggle.com/competitions/house-prices-advanced-regression-techniques
# 2. Click "Submit Predictions"
# 3. Upload submission.csv

# Note: No Kaggle score is claimed here unless actually submitted.
```

---

## 18. Limitations

- Dataset covers only Ames, Iowa (2006–2010). Not transferable to other cities or time periods.
- No time-series features (interest rates, economic conditions, YoY appreciation).
- Extreme luxury or unique properties may be under/over-estimated.
- No geospatial features (distance to schools, transit, parks).
- The model does not account for renovations made after the sale year.

---

## 19. Future Improvements

- [ ] XGBoost / LightGBM for potentially lower RMSE
- [ ] SHAP values for per-prediction feature attribution
- [ ] Stacking ensemble (blend Ridge + RF)
- [ ] User accounts with database-backed prediction history
- [ ] Real MLS data integration
- [ ] Deployment to cloud (Render/Railway + Vercel)
- [ ] CI/CD with GitHub Actions

---

## 20. Conclusion

HOMESCAPE AI demonstrates that a complete ML project — from raw dataset to a polished, real-time web application — can be built cleanly and transparently. The Ridge Regression model achieves **R² = 0.9263** and **RMSE = $20,179** on unseen validation data, explaining 92.6% of the variance in Ames, Iowa house prices.

All metrics, charts, and predictions shown in the UI are sourced from the actual training run with zero hardcoded values.

---

## 21. License & Credits

- **Dataset:** Dean De Cock / Kaggle (not redistributed in this repo)
- **Project code:** MIT License
- **Fonts:** Google Fonts (Fraunces, Inter, JetBrains Mono)

---

> Built as an interview-ready, beginner-friendly ML portfolio project.  
> *Prices are for educational purposes only and reflect Ames, Iowa 2006–2010 market conditions.*
