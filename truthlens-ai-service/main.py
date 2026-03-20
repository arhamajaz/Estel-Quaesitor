from __future__ import annotations

from contextlib import asynccontextmanager
import json
import os
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field

from ml_engine import MLEngine


class AnalyzeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    text: str = Field(
        ...,
        min_length=30,
        max_length=120_000,
        description="Full article text/content passed from Node.js orchestrator",
    )


class AnalyzeResponse(BaseModel):
    fake_news_probability: float = Field(..., ge=0.0, le=1.0)
    bias_label: str
    clickbait_score: float = Field(..., ge=0.0, le=1.0)
    sentiment: str
    explainability: "ExplainabilityResponse"


class FlaggedSentenceResponse(BaseModel):
    text: str
    score: float = Field(..., ge=0.0, le=1.0)
    reason: str
    fake_probability: float = Field(..., ge=0.0, le=1.0)
    bias_probability: float = Field(..., ge=0.0, le=1.0)


class ExplainabilityResponse(BaseModel):
    flagged_sentences: list[FlaggedSentenceResponse]
    trigger_words: list[str]


class ErrorResponse(BaseModel):
    error: dict[str, Any]


METRICS_JSON_PATH = Path(os.getenv("METRICS_JSON_PATH", "metrics.json"))


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Modern FastAPI startup/shutdown lifecycle.
    Models are loaded once and stored in app.state.
    """
    engine = MLEngine()
    await run_in_threadpool(engine.load_models)
    app.state.ml_engine = engine
    yield
    app.state.ml_engine = None


app = FastAPI(
    title="TruthLens AI Microservice",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS kept configurable for local integration with Node backend and UI.
cors_origins_raw = os.getenv("CORS_ORIGINS", "*")
allowed_origins = (
    ["*"]
    if cors_origins_raw.strip() == "*"
    else [origin.strip() for origin in cors_origins_raw.split(",") if origin.strip()]
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _request: Request, exc: RequestValidationError
) -> JSONResponse:
    return JSONResponse(
        status_code=400,
        content={
            "error": {
                "code": "VALIDATION_ERROR",
                "message": "Request payload validation failed",
                "details": exc.errors(),
            }
        },
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": {
                "code": "HTTP_ERROR",
                "message": exc.detail,
            }
        },
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, _exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "message": "Unexpected server error during NLP inference",
            }
        },
    )


@app.get("/health", response_model=dict[str, str], tags=["health"])
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post(
    "/api/v1/ml/analyze",
    response_model=AnalyzeResponse,
    responses={400: {"model": ErrorResponse}, 500: {"model": ErrorResponse}},
    tags=["ml"],
)
async def analyze(payload: AnalyzeRequest, request: Request) -> AnalyzeResponse:
    engine: MLEngine = request.app.state.ml_engine

    # Run CPU/GPU-heavy inference off the event loop.
    result = await run_in_threadpool(engine.analyze_text, payload.text)

    return AnalyzeResponse(
        fake_news_probability=result.fake_news_probability,
        bias_label=result.bias_label,
        clickbait_score=result.clickbait_score,
        sentiment=result.sentiment,
        explainability=ExplainabilityResponse(
            flagged_sentences=[
                FlaggedSentenceResponse(
                    text=item.text,
                    score=item.score,
                    reason=item.reason,
                    fake_probability=item.fake_probability,
                    bias_probability=item.bias_probability,
                )
                for item in result.explainability.flagged_sentences
            ],
            trigger_words=result.explainability.trigger_words,
        ),
    )


@app.get(
    "/api/v1/ml/metrics",
    response_model=dict[str, Any],
    responses={404: {"model": ErrorResponse}, 500: {"model": ErrorResponse}},
    tags=["ml"],
)
async def get_metrics() -> dict[str, Any]:
    """
    Returns model-evaluation metrics produced by evaluate_model.py.
    """
    if not METRICS_JSON_PATH.exists():
        return JSONResponse(
            status_code=404,
            content={
                "error": {
                    "code": "METRICS_NOT_FOUND",
                    "message": (
                        f"Metrics file not found at '{METRICS_JSON_PATH}'. "
                        "Run evaluate_model.py first."
                    ),
                }
            },
        )

    try:
        with METRICS_JSON_PATH.open("r", encoding="utf-8") as file:
            payload = json.load(file)
    except json.JSONDecodeError:
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "METRICS_FILE_INVALID",
                    "message": "metrics.json exists but is not valid JSON.",
                }
            },
        )
    except OSError as exc:
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "METRICS_READ_ERROR",
                    "message": f"Could not read metrics file: {exc}",
                }
            },
        )

    if not isinstance(payload, dict):
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "METRICS_FILE_INVALID",
                    "message": "metrics.json must contain a JSON object.",
                }
            },
        )

    return payload


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=int(os.getenv("PORT", "8001")))
