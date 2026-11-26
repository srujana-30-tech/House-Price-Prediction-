"""
HOMESCAPE AI — Optional Streamlit Fallback Demo
================================================
Run (from project root, with venv active):
  streamlit run app.py

This is a minimal fallback demo — the main app is the React frontend.
Build this ONLY after the FastAPI backend works.
"""

import streamlit as st
import pandas as pd
import numpy as np
import joblib
import json
import os
from pathlib import Path

# ── Page config ───────────────────────────────────────────────────────────
st.set_page_config(
    page_title="HOMESCAPE AI",
    page_icon="🏠",
    layout="wide",
    initial_sidebar_state="expanded",
)

ROOT = Path(__file__).parent

# ── Load model & schema ───────────────────────────────────────────────────
@st.cache_resource
def load_model():
    path = ROOT / "models" / "best_model.pkl"
    if not path.exists():
        return None
    return joblib.load(path)

@st.cache_data
def load_schema():
    path = ROOT / "outputs" / "schema.json"
    if not path.exists():
        return {}
    with open(path) as f:
        return json.load(f)

@st.cache_data
def load_metrics():
    path = ROOT / "outputs" / "metrics.json"
    if not path.exists():
        return {}
    with open(path) as f:
        return json.load(f)

@st.cache_data
def load_defaults():
    path = ROOT / "outputs" / "training_defaults.json"
    if not path.exists():
        return {}
    with open(path) as f:
        return json.load(f)

model    = load_model()
schema   = load_schema()
metrics  = load_metrics()
defaults = load_defaults()

# ── Sidebar ───────────────────────────────────────────────────────────────
st.sidebar.markdown("## 🏠 HOMESCAPE AI")
st.sidebar.markdown("*Intelligent Property Valuation*")
st.sidebar.markdown("---")

page = st.sidebar.radio("Navigate", ["🏷️ Predict", "📊 Model Insights", "ℹ️ About"])

# ══════════════════════════════════════════════════════════════════════════
# PREDICT PAGE
# ══════════════════════════════════════════════════════════════════════════
if page == "🏷️ Predict":
    st.title("Estimate Your Property Value")
    st.markdown("Fill in property details to get an ML-powered price estimate.")

    if model is None:
        st.error("⚠️ Model not found. Run `python src/train.py` first.")
        st.stop()

    with st.form("prediction_form"):
        col1, col2, col3 = st.columns(3)

        with col1:
            st.subheader("Property Info")
            overall_qual  = st.slider("Overall Quality (1–10)", 1, 10, 6)
            gr_liv_area   = st.number_input("Living Area (sqft)", 300, 8000, 1500, step=50)
            lot_area      = st.number_input("Lot Area (sqft)", 1300, 215000, 9000, step=100)
            year_built    = st.number_input("Year Built", 1872, 2010, 2000)
            year_remod    = st.number_input("Year Remodeled", 1950, 2010, int(year_built))

        with col2:
            st.subheader("Interior")
            bedrooms      = st.slider("Bedrooms Above Grade", 0, 8, 3)
            full_bath     = st.slider("Full Bathrooms", 0, 4, 2)
            half_bath     = st.slider("Half Bathrooms", 0, 2, 0)
            kitchen_qual  = st.selectbox("Kitchen Quality", ["Ex","Gd","TA","Fa","Po"], index=1)
            tot_rms       = st.slider("Total Rooms Above Grade", 2, 15, 7)

        with col3:
            st.subheader("Features")
            garage_cars   = st.slider("Garage Capacity (cars)", 0, 4, 2)
            garage_area   = st.number_input("Garage Area (sqft)", 0, 1500, 480, step=10)
            bsmt_sf       = st.number_input("Basement Area (sqft)", 0, 6000, 900, step=50)
            neighborhood  = st.selectbox("Neighborhood",
                schema.get("Neighborhood", {}).get("categories", ["NAmes","CollgCr","OldTown"]),
                index=0)
            central_air   = st.radio("Central Air", ["Y", "N"], horizontal=True)

        submitted = st.form_submit_button("🏠 Calculate Property Value", use_container_width=True)

    if submitted:
        house = dict(defaults)
        house.update({
            "OverallQual":  overall_qual,
            "GrLivArea":    gr_liv_area,
            "LotArea":      lot_area,
            "YearBuilt":    year_built,
            "YearRemodAdd": max(year_remod, year_built),
            "BedroomAbvGr": bedrooms,
            "FullBath":     full_bath,
            "HalfBath":     half_bath,
            "KitchenQual":  kitchen_qual,
            "TotRmsAbvGrd": tot_rms,
            "GarageCars":   float(garage_cars),
            "GarageArea":   float(garage_area),
            "TotalBsmtSF":  float(bsmt_sf),
            "Neighborhood": neighborhood,
            "CentralAir":   central_air,
        })
        house.pop("SalePrice", None)
        house.pop("Id", None)

        with st.spinner("Computing estimate..."):
            df_input = pd.DataFrame([house])
            price    = float(model.predict(df_input)[0])

        st.success(f"### Estimated Sale Price: **${price:,.2f}**")
        st.info(
            "⚠️ Reflects Ames, Iowa housing market conditions 2006–2010. "
            "Not a current market valuation."
        )

        m = metrics.get("models", [{}])[0]
        with st.expander("Model details"):
            st.write(f"**Best model:** {metrics.get('best_model','—')}")
            for row in metrics.get("models",[]):
                if row["model"] == metrics.get("best_model"):
                    st.write(f"MAE: ${row['MAE']:,.0f}  |  RMSE: ${row['RMSE']:,.0f}  |  R²: {row['R2']:.4f}")

# ══════════════════════════════════════════════════════════════════════════
# INSIGHTS PAGE
# ══════════════════════════════════════════════════════════════════════════
elif page == "📊 Model Insights":
    st.title("Model Performance & Insights")

    if not metrics:
        st.error("Run `python src/train.py` first.")
        st.stop()

    best_model = metrics.get("best_model", "—")
    models     = metrics.get("models", [])
    best       = next((m for m in models if m["model"] == best_model), {})

    col1, col2, col3, col4 = st.columns(4)
    col1.metric("Best Model", best_model)
    col2.metric("MAE",  f"${best.get('MAE',0):,.0f}")
    col3.metric("RMSE", f"${best.get('RMSE',0):,.0f}")
    col4.metric("R²",   f"{best.get('R2',0):.4f}")

    st.subheader("Model Comparison")
    df_m = pd.DataFrame(models)
    df_m = df_m.rename(columns={"model":"Model","MAE":"MAE ($)","RMSE":"RMSE ($)","R2":"R²"})
    st.dataframe(df_m[["Model","MAE ($)","RMSE ($)","R²"]], use_container_width=True)

    # Feature importance
    fi_path = ROOT / "outputs" / "feature_importance.json"
    if fi_path.exists():
        import json
        with open(fi_path) as f:
            fi_data = json.load(f)
        df_fi = pd.DataFrame(fi_data).head(15)
        st.subheader("Top Feature Importances (Permutation)")
        st.bar_chart(df_fi.set_index("feature")["importance"])

    # Charts
    chart_dir = ROOT / "outputs"
    for name, caption in [
        ("actual_vs_predicted.png",  "Actual vs Predicted"),
        ("residual_plot.png",        "Residuals"),
        ("model_comparison.png",     "Model Comparison"),
        ("cv_results.png",           "5-Fold CV Results"),
    ]:
        p = chart_dir / name
        if p.exists():
            st.subheader(caption)
            st.image(str(p))

# ══════════════════════════════════════════════════════════════════════════
# ABOUT PAGE
# ══════════════════════════════════════════════════════════════════════════
elif page == "ℹ️ About":
    st.title("About HOMESCAPE AI")
    st.markdown("""
    **HOMESCAPE AI** is a complete machine learning project for house price prediction
    using the Ames, Iowa housing dataset from Kaggle.

    ### Dataset
    - **Source:** Kaggle — House Prices: Advanced Regression Techniques
    - **Training rows:** 1,460 | **Features:** 79 | **Target:** SalePrice
    - Prices reflect **Ames, Iowa 2006–2010** market conditions.

    ### Models Used
    | Model | Type |
    |-------|------|
    | Linear Regression | Baseline |
    | Ridge Regression | Regularised linear |
    | Decision Tree | Non-linear |
    | Random Forest | Ensemble |

    ### Tech Stack
    Python · scikit-learn · Pandas · NumPy · FastAPI · React · Tailwind CSS

    ### Note
    This is a **portfolio/educational project**. Predictions are not current market valuations.
    """)
