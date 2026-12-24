import json
import math
import os
from datetime import datetime, timezone
from typing import List, Optional

import numpy as np
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(
    title="AEGIS AI Safety Service",
    description="Privacy-first risk analysis, movement anomaly detection, and audio distress classification for AEGIS.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

VERIFIED_INCIDENTS_PATH = os.getenv("VERIFIED_INCIDENTS_PATH", "")
VERIFIED_INCIDENTS: list[dict] = []
if VERIFIED_INCIDENTS_PATH and os.path.exists(VERIFIED_INCIDENTS_PATH):
    with open(VERIFIED_INCIDENTS_PATH, "r", encoding="utf-8") as f:
        VERIFIED_INCIDENTS = json.load(f)


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lon / 2) ** 2
    )
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


class RiskAnalyzeRequest(BaseModel):
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    local_hour: Optional[int] = Field(default=None, ge=0, le=23)
    radius_km: float = Field(default=1.5, gt=0, le=25)


class RiskAnalyzeResponse(BaseModel):
    risk_level: str
    data_available: bool
    nearby_verified_incidents: int
    reason: str
    data_source: str
    confidence: float
    limitations: str
    last_updated: str


class MovementSample(BaseModel):
    x: float
    y: float
    z: float
    speed_mps: Optional[float] = None
    timestamp_ms: int


class MovementAnalyzeRequest(BaseModel):
    samples: List[MovementSample]


class MovementAnalyzeResponse(BaseModel):
    anomaly_detected: bool
    anomaly_type: Optional[str]
    confidence: float
    reason: str
    limitations: str


class AudioAnalyzeRequest(BaseModel):
    rms_db: float = Field(..., ge=-120, le=20)
    peak_db: Optional[float] = Field(default=None, ge=-120, le=20)
    duration_ms: int = Field(default=1000, ge=100)
    transcript: Optional[str] = None
    custom_keywords: List[str] = Field(default_factory=lambda: ["help", "stop", "emergency", "sos", "leave me"])
    sensitivity: str = Field(default="medium")


class AudioAnalyzeResponse(BaseModel):
    distress_detected: bool
    trigger_confirmation: bool
    confidence: float
    matched_keywords: List[str]
    reason: str
    disclaimer: str


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "aegis-ai-backend",
        "verified_dataset_loaded": len(VERIFIED_INCIDENTS) > 0,
        "verified_incident_count": len(VERIFIED_INCIDENTS),
    }


@app.post("/api/v1/risk/analyze", response_model=RiskAnalyzeResponse)
def analyze_risk(req: RiskAnalyzeRequest):
    now_iso = datetime.now(timezone.utc).isoformat()
    hour = req.local_hour if req.local_hour is not None else datetime.now(timezone.utc).hour
    is_late_night = hour >= 22 or hour <= 4

    if len(VERIFIED_INCIDENTS) == 0:
        return RiskAnalyzeResponse(
            risk_level="unknown" if not is_late_night else "elevated_caution",
            data_available=False,
            nearby_verified_incidents=0,
            reason=(
                "Late-night hours detected; exercise standard situational awareness. "
                "No verified local incident dataset is loaded for this area."
                if is_late_night
                else "No verified local crime or incident dataset is loaded for this area."
            ),
            data_source="No verified local incident dataset configured (time-of-day context only)",
            confidence=0.25 if is_late_night else 0.0,
            limitations="AI cannot predict crime with certainty. Connect a verified municipal or user-consented incident dataset for spatial risk scoring.",
            last_updated=now_iso,
        )

    nearby = [
        inc
        for inc in VERIFIED_INCIDENTS
        if isinstance(inc.get("latitude"), (int, float))
        and isinstance(inc.get("longitude"), (int, float))
        and haversine_km(req.latitude, req.longitude, inc["latitude"], inc["longitude"]) <= req.radius_km
    ]
    count = len(nearby)

    if count >= 5 or (count >= 2 and is_late_night):
        risk_level = "high"
        confidence = 0.72
    elif count >= 2 or is_late_night:
        risk_level = "moderate"
        confidence = 0.58
    else:
        risk_level = "low"
        confidence = 0.62

    return RiskAnalyzeResponse(
        risk_level=risk_level,
        data_available=True,
        nearby_verified_incidents=count,
        reason=f"Found {count} verified historical incident(s) within {req.radius_km:.1f} km"
        + (" during late-night hours." if is_late_night else "."),
        data_source=f"Verified Incident Dataset ({os.path.basename(VERIFIED_INCIDENTS_PATH)})",
        confidence=confidence,
        limitations="Historical incident density indicates past reports only and does not guarantee future safety or predict crime.",
        last_updated=now_iso,
    )


@app.post("/api/v1/movement/analyze", response_model=MovementAnalyzeResponse)
def analyze_movement(req: MovementAnalyzeRequest):
    if len(req.samples) < 5:
        return MovementAnalyzeResponse(
            anomaly_detected=False,
            anomaly_type=None,
            confidence=0.0,
            reason="Insufficient movement samples (minimum 5 required).",
            limitations="Requires continuous accelerometer/GPS samples with user consent.",
        )

    magnitudes = np.array(
        [math.sqrt(s.x ** 2 + s.y ** 2 + s.z ** 2) for s in req.samples],
        dtype=np.float64,
    )
    peak_g = float(np.max(magnitudes))
    std_g = float(np.std(magnitudes))

    if peak_g > 2.8 and std_g > 0.6:
        return MovementAnalyzeResponse(
            anomaly_detected=True,
            anomaly_type="sudden_impact_or_shake",
            confidence=min(0.85, 0.5 + (peak_g - 2.8) * 0.15),
            reason=f"High-intensity motion spike detected (peak {peak_g:.2f}g, variance {std_g:.2f}).",
            limitations="Sudden motion spikes can also occur from dropping the phone or running; user confirmation is required.",
        )

    return MovementAnalyzeResponse(
        anomaly_detected=False,
        anomaly_type=None,
        confidence=0.75,
        reason="Movement pattern is within normal baseline range.",
        limitations="Movement heuristics only detect abrupt physical motion changes.",
    )


@app.post("/api/v1/audio/analyze", response_model=AudioAnalyzeResponse)
def analyze_audio(req: AudioAnalyzeRequest):
    thresholds = {"low": -10.0, "medium": -18.0, "high": -26.0}
    db_threshold = thresholds.get(req.sensitivity, -18.0)

    matched: list[str] = []
    if req.transcript:
        lower_text = req.transcript.lower()
        matched = [kw for kw in req.custom_keywords if kw.lower().strip() in lower_text]

    loud_spike = req.rms_db >= db_threshold
    distress_detected = len(matched) > 0 or loud_spike

    confidence = 0.0
    if len(matched) > 0 and loud_spike:
        confidence = 0.78
    elif len(matched) > 0:
        confidence = 0.68
    elif loud_spike:
        confidence = 0.48

    reason_parts = []
    if matched:
        reason_parts.append(f"Matched distress keyword(s): {', '.join(matched)}")
    if loud_spike:
        reason_parts.append(f"Elevated audio level ({req.rms_db:.1f} dB >= {db_threshold:.1f} dB threshold)")
    if not reason_parts:
        reason_parts.append("Audio level and keywords within normal range")

    return AudioAnalyzeResponse(
        distress_detected=distress_detected,
        trigger_confirmation=distress_detected,
        confidence=confidence,
        matched_keywords=matched,
        reason="; ".join(reason_parts),
        disclaimer="Audio monitoring cannot reliably detect violence or emergencies from sound alone. Always confirm with the user before triggering SOS.",
    )
