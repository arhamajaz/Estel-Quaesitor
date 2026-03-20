"""
Fine-tuning boilerplate for fake-news classification with Hugging Face Trainer.

Usage examples:
1) LIAR-style CSV:
   python train.py --train_file data/liar_train.csv --val_file data/liar_val.csv --text_col statement --label_col label

2) ISOT-style CSV:
   python train.py --train_file data/isot_train.csv --val_file data/isot_val.csv --text_col text --label_col label
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
from typing import Any

import evaluate
import numpy as np
from datasets import DatasetDict, load_dataset
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from transformers import (
    AutoModelForSequenceClassification,
    AutoTokenizer,
    DataCollatorWithPadding,
    Trainer,
    TrainingArguments,
)


@dataclass(frozen=True)
class TrainConfig:
    train_file: str
    val_file: str
    text_col: str
    label_col: str
    model_name: str
    output_dir: str
    num_labels: int
    max_length: int
    epochs: int
    learning_rate: float
    train_batch_size: int
    eval_batch_size: int


def parse_args() -> TrainConfig:
    parser = argparse.ArgumentParser()
    parser.add_argument("--train_file", type=str, required=True)
    parser.add_argument("--val_file", type=str, required=True)
    parser.add_argument("--text_col", type=str, default="text")
    parser.add_argument("--label_col", type=str, default="label")
    parser.add_argument("--model_name", type=str, default="roberta-base")
    parser.add_argument("--output_dir", type=str, default="./artifacts/fake_news_roberta")
    parser.add_argument("--num_labels", type=int, default=2)
    parser.add_argument("--max_length", type=int, default=384)
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--learning_rate", type=float, default=2e-5)
    parser.add_argument("--train_batch_size", type=int, default=8)
    parser.add_argument("--eval_batch_size", type=int, default=16)
    args = parser.parse_args()

    return TrainConfig(
        train_file=args.train_file,
        val_file=args.val_file,
        text_col=args.text_col,
        label_col=args.label_col,
        model_name=args.model_name,
        output_dir=args.output_dir,
        num_labels=args.num_labels,
        max_length=args.max_length,
        epochs=args.epochs,
        learning_rate=args.learning_rate,
        train_batch_size=args.train_batch_size,
        eval_batch_size=args.eval_batch_size,
    )


def load_data(config: TrainConfig) -> DatasetDict:
    """
    Expect CSV with columns:
    - text column (article body/headline)
    - label column (0/1 for binary fake-news task)
    """
    data_files = {"train": config.train_file, "validation": config.val_file}
    dataset = load_dataset("csv", data_files=data_files)
    return dataset


def build_tokenizer(model_name: str):
    return AutoTokenizer.from_pretrained(model_name, use_fast=True)


def preprocess_factory(config: TrainConfig, tokenizer):
    def preprocess(batch: dict[str, Any]) -> dict[str, Any]:
        texts = batch[config.text_col]
        labels = batch[config.label_col]
        tokenized = tokenizer(
            texts,
            truncation=True,
            max_length=config.max_length,
        )
        tokenized["labels"] = labels
        return tokenized

    return preprocess


def compute_metrics(eval_pred):
    logits, labels = eval_pred
    predictions = np.argmax(logits, axis=-1)

    return {
        "accuracy": accuracy_score(labels, predictions),
        "f1_macro": f1_score(labels, predictions, average="macro"),
        "precision_macro": precision_score(labels, predictions, average="macro"),
        "recall_macro": recall_score(labels, predictions, average="macro"),
    }


def main() -> None:
    config = parse_args()

    dataset = load_data(config)
    tokenizer = build_tokenizer(config.model_name)
    preprocess = preprocess_factory(config, tokenizer)

    encoded = dataset.map(preprocess, batched=True)
    encoded = encoded.remove_columns(
        [
            col
            for col in encoded["train"].column_names
            if col not in {"input_ids", "attention_mask", "labels"}
        ]
    )
    encoded.set_format(type="torch")

    model = AutoModelForSequenceClassification.from_pretrained(
        config.model_name,
        num_labels=config.num_labels,
    )

    data_collator = DataCollatorWithPadding(tokenizer=tokenizer)
    _ = evaluate.load("accuracy")  # Optional utility placeholder.

    training_args = TrainingArguments(
        output_dir=config.output_dir,
        per_device_train_batch_size=config.train_batch_size,
        per_device_eval_batch_size=config.eval_batch_size,
        learning_rate=config.learning_rate,
        num_train_epochs=config.epochs,
        weight_decay=0.01,
        eval_strategy="epoch",
        save_strategy="epoch",
        logging_steps=50,
        load_best_model_at_end=True,
        metric_for_best_model="f1_macro",
        greater_is_better=True,
        save_total_limit=2,
        fp16=False,  # Set True on supported GPUs for speed.
        report_to="none",
    )

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=encoded["train"],
        eval_dataset=encoded["validation"],
        tokenizer=tokenizer,
        data_collator=data_collator,
        compute_metrics=compute_metrics,
    )

    trainer.train()
    metrics = trainer.evaluate()
    print("Final validation metrics:", metrics)

    trainer.save_model(config.output_dir)
    tokenizer.save_pretrained(config.output_dir)


if __name__ == "__main__":
    main()
