from __future__ import annotations

import os
from pathlib import Path

from transformers import AutoModelForSequenceClassification, AutoTokenizer


def download_model(model_id: str, cache_dir: str | None) -> None:
    """
    Download tokenizer + model weights during Docker build.
    This avoids first-request/runtime cold-start downloads on cloud platforms.
    """
    AutoTokenizer.from_pretrained(model_id, cache_dir=cache_dir)
    AutoModelForSequenceClassification.from_pretrained(
        model_id,
        cache_dir=cache_dir,
    )


def main() -> None:
    zero_shot_model = os.getenv("ZERO_SHOT_MODEL_NAME", "valhalla/distilbart-mnli-12-1")
    sentiment_model = os.getenv(
        "SENTIMENT_MODEL_NAME",
        "distilbert-base-uncased-finetuned-sst-2-english",
    )
    hf_home = os.getenv("HF_HOME", "/opt/hf-cache")

    Path(hf_home).mkdir(parents=True, exist_ok=True)

    print(f"[download] cache_dir={hf_home}")
    print(f"[download] zero_shot_model={zero_shot_model}")
    print(f"[download] sentiment_model={sentiment_model}")

    download_model(zero_shot_model, hf_home)
    download_model(sentiment_model, hf_home)

    print("[download] completed model cache warmup")


if __name__ == "__main__":
    main()
