from __future__ import annotations

import argparse
from dataclasses import dataclass
import json
from pathlib import Path
from typing import Any, Iterable, Literal

import matplotlib

# Use a non-interactive backend so plotting works in servers/CI without display.
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    precision_recall_fscore_support,
)

from ml_engine import MLEngine


BinaryLabel = Literal["fake", "real"]


@dataclass(frozen=True)
class EvaluationConfig:
    dataset_path: Path
    metrics_output_path: Path
    confusion_matrix_path: Path
    fake_threshold: float


@dataclass(frozen=True)
class EvaluationArtifacts:
    metrics: dict[str, Any]
    metrics_output_path: Path
    confusion_matrix_path: Path


def parse_args() -> EvaluationConfig:
    parser = argparse.ArgumentParser(
        description="Evaluate TruthLens NLP inference quality on a labeled CSV dataset."
    )
    parser.add_argument(
        "--dataset",
        type=str,
        default="data/sample_eval.csv",
        help="Path to CSV with columns: text,true_label",
    )
    parser.add_argument(
        "--metrics-output",
        type=str,
        default="metrics.json",
        help="Output path for computed metrics JSON",
    )
    parser.add_argument(
        "--confusion-matrix-output",
        type=str,
        default="confusion_matrix.png",
        help="Output path for confusion matrix image",
    )
    parser.add_argument(
        "--fake-threshold",
        type=float,
        default=0.5,
        help="Probability threshold above which prediction is labeled as 'fake'",
    )
    args = parser.parse_args()

    threshold = max(0.0, min(1.0, args.fake_threshold))
    return EvaluationConfig(
        dataset_path=Path(args.dataset),
        metrics_output_path=Path(args.metrics_output),
        confusion_matrix_path=Path(args.confusion_matrix_output),
        fake_threshold=threshold,
    )


def ensure_parent_directory(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)


def load_or_create_dataset(dataset_path: Path) -> pd.DataFrame:
    """
    Loads evaluation CSV from disk. If missing, creates a tiny mock dataset so
    this script can run immediately.
    """
    ensure_parent_directory(dataset_path)

    if not dataset_path.exists():
        mock_records = [
            {
                "text": "Breaking: You won't believe this shocking secret about government chips!",
                "true_label": "fake",
            },
            {
                "text": "Reuters reports central bank policy update with official statement.",
                "true_label": "real",
            },
            {
                "text": "Viral post claims miracle cure with no clinical evidence.",
                "true_label": "fake",
            },
            {
                "text": "Public health agency released audited weekly disease surveillance data.",
                "true_label": "real",
            },
            {
                "text": "Pants on Fire claim: election data was secretly rewritten overnight.",
                "true_label": "fake",
            },
            {
                "text": "Independent review confirms figures in the quarterly labor report.",
                "true_label": "real",
            },
            {
                "text": "Experts say the story is misleading and omits critical context.",
                "true_label": "fake",
            },
            {
                "text": "Official budget document and parliamentary transcript are publicly available.",
                "true_label": "real",
            },
        ]
        pd.DataFrame(mock_records).to_csv(dataset_path, index=False)

    frame = pd.read_csv(dataset_path)
    required_columns = {"text", "true_label"}
    missing = required_columns - set(frame.columns)
    if missing:
        raise ValueError(
            f"Dataset is missing required columns: {', '.join(sorted(missing))}"
        )

    return frame


def normalize_true_label(raw_value: Any) -> BinaryLabel | None:
    """
    Converts heterogeneous dataset labels into binary classes:
      fake | real

    This supports common patterns from LIAR/ISOT-like data and custom CSV labels.
    Unknown labels are skipped from metric computation.
    """
    value = str(raw_value).strip().lower()
    if not value:
        return None

    fake_aliases = {
        "fake",
        "false",
        "pants-fire",
        "pants on fire",
        "mostly false",
        "barely true",
        "half true",
        "misleading",
        "hoax",
        "fabricated",
        "0",
    }
    real_aliases = {
        "real",
        "true",
        "mostly true",
        "accurate",
        "correct",
        "1",
    }

    if value in fake_aliases:
        return "fake"
    if value in real_aliases:
        return "real"
    return None


def predict_label_from_probability(
    fake_news_probability: float, fake_threshold: float
) -> BinaryLabel:
    return "fake" if fake_news_probability >= fake_threshold else "real"


def run_evaluation(config: EvaluationConfig) -> EvaluationArtifacts:
    dataset = load_or_create_dataset(config.dataset_path)

    # Reuse the same production inference engine used by FastAPI.
    engine = MLEngine()
    engine.load_models()

    y_true: list[BinaryLabel] = []
    y_pred: list[BinaryLabel] = []
    scored_items: list[dict[str, Any]] = []

    for _, row in dataset.iterrows():
        normalized_label = normalize_true_label(row["true_label"])
        if normalized_label is None:
            continue

        text = str(row["text"])
        result = engine.analyze_text(text)
        predicted_label = predict_label_from_probability(
            result.fake_news_probability,
            config.fake_threshold,
        )

        y_true.append(normalized_label)
        y_pred.append(predicted_label)
        scored_items.append(
            {
                "text": text[:180],
                "true_label": normalized_label,
                "predicted_label": predicted_label,
                "fake_news_probability": result.fake_news_probability,
            }
        )

    if not y_true:
        raise ValueError(
            "No valid labeled rows were available after normalization. "
            "Ensure true_label contains values like fake/real/true/false."
        )

    accuracy = float(accuracy_score(y_true, y_pred))
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_true,
        y_pred,
        labels=["fake"],
        average="binary",
        zero_division=0,
    )

    matrix = confusion_matrix(y_true, y_pred, labels=["real", "fake"])
    save_confusion_matrix_plot(
        matrix=matrix,
        labels=["real", "fake"],
        output_path=config.confusion_matrix_path,
    )

    metrics: dict[str, Any] = {
        "model": "truthlens-current-inference-stack",
        "dataset_path": str(config.dataset_path),
        "evaluated_samples": len(y_true),
        "fake_threshold": config.fake_threshold,
        "metrics": {
            "accuracy": round(accuracy, 4),
            "precision": round(float(precision), 4),
            "recall": round(float(recall), 4),
            "f1_score": round(float(f1), 4),
        },
        "confusion_matrix": {
            "labels": ["real", "fake"],
            "matrix": matrix.tolist(),
            "image_path": str(config.confusion_matrix_path),
        },
        "sample_predictions": scored_items[:10],
    }

    ensure_parent_directory(config.metrics_output_path)
    with config.metrics_output_path.open("w", encoding="utf-8") as file:
        json.dump(metrics, file, indent=2)

    return EvaluationArtifacts(
        metrics=metrics,
        metrics_output_path=config.metrics_output_path,
        confusion_matrix_path=config.confusion_matrix_path,
    )


def save_confusion_matrix_plot(
    matrix: Any, labels: Iterable[str], output_path: Path
) -> None:
    ensure_parent_directory(output_path)
    label_list = list(labels)

    plt.figure(figsize=(7, 5))
    sns.heatmap(
        matrix,
        annot=True,
        fmt="d",
        cmap="Blues",
        xticklabels=label_list,
        yticklabels=label_list,
    )
    plt.title("TruthLens Fake-News Classification Confusion Matrix")
    plt.xlabel("Predicted Label")
    plt.ylabel("True Label")
    plt.tight_layout()
    plt.savefig(output_path, dpi=180)
    plt.close()


def main() -> None:
    config = parse_args()
    artifacts = run_evaluation(config)

    print("Evaluation complete.")
    print(f"Metrics JSON: {artifacts.metrics_output_path}")
    print(f"Confusion Matrix: {artifacts.confusion_matrix_path}")
    print(json.dumps(artifacts.metrics["metrics"], indent=2))


if __name__ == "__main__":
    main()
