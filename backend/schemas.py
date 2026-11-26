"""
HOMESCAPE AI — Pydantic Schemas
================================
Defines request/response models for all API endpoints.
Pydantic validates incoming data and gives friendly error messages
when the user sends wrong types (e.g. string where int is expected).
"""

from typing import Optional, Union
from pydantic import BaseModel, Field, field_validator


# ═══════════════════════════════════════════════════════════════════════════
# INPUT SCHEMA — PredictionInput
# All fields Optional so the user only needs to provide what they know.
# Missing fields are filled with training medians/modes in main.py.
# ═══════════════════════════════════════════════════════════════════════════

class PredictionInput(BaseModel):
    """Fields a user can supply to get a price prediction."""

    # ── Numeric fields ────────────────────────────────────────────────────
    OverallQual:  Optional[int]   = Field(None, ge=1, le=10,
                                          description="Overall material and finish quality (1–10)")
    GrLivArea:    Optional[int]   = Field(None, ge=300, le=8000,
                                          description="Above-grade living area in sq ft")
    LotArea:      Optional[int]   = Field(None, ge=1300, le=215000,
                                          description="Lot size in sq ft")
    BedroomAbvGr: Optional[int]   = Field(None, ge=0, le=10,
                                          description="Bedrooms above grade")
    FullBath:     Optional[int]   = Field(None, ge=0, le=5,
                                          description="Full bathrooms above grade")
    HalfBath:     Optional[int]   = Field(None, ge=0, le=3,
                                          description="Half bathrooms above grade")
    TotRmsAbvGrd: Optional[int]   = Field(None, ge=2, le=15,
                                          description="Total rooms above grade (excl. bathrooms)")
    YearBuilt:    Optional[int]   = Field(None, ge=1800, le=2025,
                                          description="Year the house was built")
    YearRemodAdd: Optional[int]   = Field(None, ge=1800, le=2025,
                                          description="Year of last remodel (= YearBuilt if none)")
    GarageCars:   Optional[float] = Field(None, ge=0, le=5,
                                          description="Garage capacity in car spaces")
    GarageArea:   Optional[float] = Field(None, ge=0, le=1500,
                                          description="Garage area in sq ft")
    TotalBsmtSF:  Optional[float] = Field(None, ge=0, le=7000,
                                          description="Total basement area in sq ft")
    FirstFlrSF:   Optional[int]   = Field(None, ge=0, le=5000, alias="1stFlrSF",
                                          description="1st floor area in sq ft")
    SecondFlrSF:  Optional[int]   = Field(None, ge=0, le=3000, alias="2ndFlrSF",
                                          description="2nd floor area in sq ft")
    OpenPorchSF:  Optional[int]   = Field(None, ge=0, le=600,
                                          description="Open porch area in sq ft")
    WoodDeckSF:   Optional[int]   = Field(None, ge=0, le=1000,
                                          description="Wood deck area in sq ft")
    Fireplaces:   Optional[int]   = Field(None, ge=0, le=5,
                                          description="Number of fireplaces")
    MoSold:       Optional[int]   = Field(None, ge=1, le=12,
                                          description="Month sold (1–12)")
    YrSold:       Optional[int]   = Field(None, ge=2006, le=2025,
                                          description="Year sold")
    MSSubClass:   Optional[int]   = Field(None, description="Dwelling type code")

    # ── Categorical fields ────────────────────────────────────────────────
    Neighborhood: Optional[str]   = Field(None, description="Neighborhood")
    HouseStyle:   Optional[str]   = Field(None, description="House style")
    BldgType:     Optional[str]   = Field(None, description="Building type")
    KitchenQual:  Optional[str]   = Field(None, description="Kitchen quality")
    ExterQual:    Optional[str]   = Field(None, description="Exterior quality")
    CentralAir:   Optional[str]   = Field(None, description="Central air (Y/N)")
    Foundation:   Optional[str]   = Field(None, description="Foundation type")
    GarageType:   Optional[str]   = Field(None, description="Garage type")
    SaleType:     Optional[str]   = Field(None, description="Sale type")
    SaleCondition:Optional[str]   = Field(None, description="Sale condition")
    MSZoning:     Optional[str]   = Field(None, description="General zoning")

    @field_validator("YearRemodAdd")
    @classmethod
    def remodel_not_before_built(cls, v, info):
        year_built = info.data.get("YearBuilt")
        if year_built and v and v < year_built:
            raise ValueError("YearRemodeled cannot be before YearBuilt")
        return v

    model_config = {"populate_by_name": True}


# ═══════════════════════════════════════════════════════════════════════════
# RESPONSE SCHEMAS
# ═══════════════════════════════════════════════════════════════════════════

class PredictionResponse(BaseModel):
    predicted_price: float
    model_used:      str
    currency:        str = "USD"
    disclaimer:      str


class WhatIfInput(BaseModel):
    base_house:    PredictionInput
    changed_field: str = Field(..., description="Name of the field to change")
    new_value:     Union[float, int, str] = Field(
                        ..., description="New value for the changed field")


class WhatIfResponse(BaseModel):
    base_price:     float
    modified_price: float
    delta:          float
    changed_field:  str
    old_value:      Optional[Union[float, int, str]]
    new_value:      Union[float, int, str]


class HealthResponse(BaseModel):
    status:        str
    model_loaded:  bool
    schema_loaded: bool
