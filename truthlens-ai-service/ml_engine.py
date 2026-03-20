from __future__ import annotations

from dataclasses import dataclass
import os
import re
from typing import Any, Iterable, Sequence

import torch
from transformers import (
    AutoTokenizer,
    Pipeline,
    pipeline,
)
import spacy


@dataclass(frozen=True)
class InferenceResult:
    fake_news_probability: float
    bias_label: str
    clickbait_score: float
    sentiment: str
    explainability: "ExplainabilityResult"


@dataclass(frozen=True)
class FlaggedSentence:
    text: str
    score: float
    reason: str
    fake_probability: float
    bias_probability: float


@dataclass(frozen=True)
class ExplainabilityResult:
    flagged_sentences: list[FlaggedSentence]
    trigger_words: list[str]


class MLEngine:
    """
    Central NLP inference engine.

    Design goals:
    - Load transformer models exactly once (application startup).
    - Reuse pipelines across requests (no per-request model loading).
    - Handle long texts safely via token chunking (BERT-family max length guard).
    """

    def __init__(self) -> None:
        # Distilled NLI model keeps inference reasonably fast on CPU.
        self.zero_shot_model_name = os.getenv(
            "ZERO_SHOT_MODEL_NAME",
            "valhalla/distilbart-mnli-12-1",
        )
        # Lightweight sentiment model.
        self.sentiment_model_name = os.getenv(
            "SENTIMENT_MODEL_NAME",
            "distilbert-base-uncased-finetuned-sst-2-english",
        )

        # Hard cap prevents excessive latency when very long documents are posted.
        self.max_chunks = int(os.getenv("MAX_CHUNKS", "6"))
        self.model_max_tokens = int(os.getenv("MODEL_MAX_TOKENS", "512"))
        self.xai_max_sentences = int(os.getenv("XAI_MAX_SENTENCES", "24"))
        self.xai_min_words = int(os.getenv("XAI_MIN_WORDS", "6"))
        self.xai_top_sentences = int(os.getenv("XAI_TOP_SENTENCES", "3"))

        # Use GPU if available, otherwise CPU.
        self.device = 0 if torch.cuda.is_available() else -1

        # Runtime-loaded members (initialized in load_models).
        self.zero_shot_classifier: Pipeline
        self.sentiment_classifier: Pipeline
        self.zero_shot_tokenizer: AutoTokenizer
        self.sentiment_tokenizer: AutoTokenizer
        self.spacy_nlp: Any

        self.trigger_lexicon = {
            "shocking",
            "outrageous",
            "urgent",
            "catastrophe",
            "disaster",
            "secret",
            "exposed",
            "must",
            "never",
            "always",
            "everyone",
            "nobody",
            "fraud",
            "hoax",
            "miracle",
            "guaranteed",
            "exclusive",
            "breaking",
            "bombshell",
            "corrupt",
            "traitor",
            "propaganda",
            "destroyed",
            "evil",
            "crisis",
            "danger",
            "fake",
            "lies",
            "lie",
            "massive",
            "proof",
            "hidden",
        }

    def load_models(self) -> None:
        """
        Load all NLP assets exactly once.
        Called from FastAPI lifespan startup hook.
        """
        self.zero_shot_tokenizer = AutoTokenizer.from_pretrained(
            self.zero_shot_model_name
        )
        self.sentiment_tokenizer = AutoTokenizer.from_pretrained(
            self.sentiment_model_name
        )

        self.zero_shot_classifier = pipeline(
            task="zero-shot-classification",
            model=self.zero_shot_model_name,
            tokenizer=self.zero_shot_tokenizer,
            device=self.device,
        )
        self.sentiment_classifier = pipeline(
            task="sentiment-analysis",
            model=self.sentiment_model_name,
            tokenizer=self.sentiment_tokenizer,
            device=self.device,
        )

        # Keep spaCy lightweight and dependency-safe by using blank English + sentencizer.
        self.spacy_nlp = spacy.blank("en")
        if "sentencizer" not in self.spacy_nlp.pipe_names:
            self.spacy_nlp.add_pipe("sentencizer")

    def analyze_text(self, text: str) -> InferenceResult:
        """
        Full inference entrypoint used by the API endpoint.
        """
        cleaned = self._normalize_text(text)
        chunks = self._chunk_text(cleaned, self.zero_shot_tokenizer)

        fake_prob = self._infer_fake_news_probability(chunks)
        bias_label = self._infer_bias_label(chunks)
        clickbait_score = self._infer_clickbait_score(chunks)
        sentiment = self._infer_sentiment(chunks)
        explainability = self._safe_explain_prediction(cleaned)

        return InferenceResult(
            fake_news_probability=round(fake_prob, 4),
            bias_label=bias_label,
            clickbait_score=round(clickbait_score, 4),
            sentiment=sentiment,
            explainability=explainability,
        )

    def explain_prediction(self, text: str) -> ExplainabilityResult:
        """
        Sentence-level explainability:
        - split article into sentences
        - batch-run fake and bias scoring on sentences
        - rank highest-risk sentences
        - extract trigger words for frontend highlighting
        """
        normalized_text = self._normalize_text(text)
        candidate_sentences = self._select_xai_sentences(normalized_text)
        if not candidate_sentences:
            return ExplainabilityResult(flagged_sentences=[], trigger_words=[])

        fake_outputs = self._as_output_list(
            self.zero_shot_classifier(
                sequences=candidate_sentences,
                candidate_labels=["fake news", "real news"],
                multi_label=False,
                hypothesis_template="This sentence is {}.",
            ),
            len(candidate_sentences),
        )
        bias_outputs = self._as_output_list(
            self.zero_shot_classifier(
                sequences=candidate_sentences,
                candidate_labels=["subjective", "objective", "left", "center", "right"],
                multi_label=True,
                hypothesis_template="The framing of this sentence is {}.",
            ),
            len(candidate_sentences),
        )

        scored_sentences: list[FlaggedSentence] = []
        for sentence_text, fake_output, bias_output in zip(
            candidate_sentences, fake_outputs, bias_outputs
        ):
            fake_probability = self._label_score(fake_output, "fake news")
            subjective_probability = self._label_score(bias_output, "subjective")
            extreme_bias_probability = max(
                self._label_score(bias_output, "left"),
                self._label_score(bias_output, "right"),
            )
            bias_probability = max(subjective_probability, extreme_bias_probability)
            risk_score = min(1.0, fake_probability * 0.65 + bias_probability * 0.35)
            reason = self._build_sentence_reason(
                fake_probability,
                subjective_probability,
                extreme_bias_probability,
                sentence_text,
            )

            scored_sentences.append(
                FlaggedSentence(
                    text=sentence_text,
                    score=round(risk_score, 4),
                    reason=reason,
                    fake_probability=round(fake_probability, 4),
                    bias_probability=round(bias_probability, 4),
                )
            )

        scored_sentences.sort(key=lambda item: item.score, reverse=True)
        top_sentences = scored_sentences[: self.xai_top_sentences]
        trigger_words = self._extract_trigger_words([item.text for item in top_sentences])

        return ExplainabilityResult(
            flagged_sentences=top_sentences,
            trigger_words=trigger_words,
        )

    def _safe_explain_prediction(self, text: str) -> ExplainabilityResult:
        try:
            return self.explain_prediction(text)
        except Exception:
            # XAI must never break the main inference path.
            return ExplainabilityResult(flagged_sentences=[], trigger_words=[])

    def _normalize_text(self, text: str) -> str:
        """
        Normalize whitespace/sentence boundaries with spaCy.
        """
        doc = self.spacy_nlp(text.strip())
        sentences = [sentence.text.strip() for sentence in doc.sents if sentence.text.strip()]
        normalized = " ".join(sentences)
        return normalized if normalized else text.strip()

    def _select_xai_sentences(self, text: str) -> list[str]:
        doc = self.spacy_nlp(text)
        selected: list[str] = []
        for sentence in doc.sents:
            content = sentence.text.strip()
            if not content:
                continue
            word_count = len(content.split())
            if word_count < self.xai_min_words:
                continue
            selected.append(content)
            if len(selected) >= self.xai_max_sentences:
                break
        return selected

    def _chunk_text(
        self,
        text: str,
        tokenizer: AutoTokenizer,
    ) -> list[tuple[str, int]]:
        """
        Token-safe chunking for long documents.

        Why needed:
        Most BERT/RoBERTa-style models fail or truncate heavily beyond ~512 tokens.
        This method splits long inputs into safe chunks and keeps token counts for
        weighted aggregation.
        """
        # Reserve 2 spots for special tokens added by the model.
        effective_max = max(8, self.model_max_tokens - 2)

        encoding = tokenizer(
            text,
            add_special_tokens=False,
            return_attention_mask=False,
            return_token_type_ids=False,
            truncation=False,
        )
        token_ids = encoding["input_ids"]
        if not token_ids:
            return [("", 1)]

        if len(token_ids) <= effective_max:
            return [(text, len(token_ids))]

        chunks: list[tuple[str, int]] = []
        for start in range(0, len(token_ids), effective_max):
            token_slice = token_ids[start : start + effective_max]
            chunk_text = tokenizer.decode(
                token_slice,
                skip_special_tokens=True,
                clean_up_tokenization_spaces=True,
            ).strip()
            if chunk_text:
                chunks.append((chunk_text, len(token_slice)))

            # Keep latency bounded for backend timeout compatibility.
            if len(chunks) >= self.max_chunks:
                break

        return chunks if chunks else [(text[:2000], 1)]

    def _infer_fake_news_probability(self, chunks: Sequence[tuple[str, int]]) -> float:
        """
        Returns probability that text is fake/misleading.
        """
        labels = ["fake news", "real news"]
        scores = []

        for chunk_text, weight in chunks:
            output = self.zero_shot_classifier(
                sequences=chunk_text,
                candidate_labels=labels,
                multi_label=False,
                hypothesis_template="This text is {}.",
            )
            fake_score = self._label_score(output, "fake news")
            scores.append((fake_score, weight))

        return self._weighted_average(scores)

    def _infer_bias_label(self, chunks: Sequence[tuple[str, int]]) -> str:
        """
        Coarse bias/specificity label.
        """
        labels = ["Left", "Center", "Right", "Subjective", "Objective"]
        label_scores = {label: 0.0 for label in labels}
        total_weight = 0

        for chunk_text, weight in chunks:
            output = self.zero_shot_classifier(
                sequences=chunk_text,
                candidate_labels=labels,
                multi_label=True,
                hypothesis_template="The political or narrative framing is {}.",
            )
            for label, score in zip(output["labels"], output["scores"]):
                label_scores[label] += score * weight
            total_weight += weight

        if total_weight == 0:
            return "Objective"

        averaged = {
            label: score / total_weight for label, score in label_scores.items()
        }
        return max(averaged, key=averaged.get)

    def _infer_clickbait_score(self, chunks: Sequence[tuple[str, int]]) -> float:
        """
        Returns probability of clickbait characteristics.
        """
        labels = ["clickbait", "not clickbait"]
        scores = []

        for chunk_text, weight in chunks:
            output = self.zero_shot_classifier(
                sequences=chunk_text,
                candidate_labels=labels,
                multi_label=False,
                hypothesis_template="This text is {}.",
            )
            clickbait_prob = self._label_score(output, "clickbait")
            scores.append((clickbait_prob, weight))

        return self._weighted_average(scores)

    def _infer_sentiment(self, chunks: Sequence[tuple[str, int]]) -> str:
        """
        Aggregates chunk-level sentiment into Positive/Negative/Neutral.
        """
        weighted_positive = 0.0
        total_weight = 0

        for chunk_text, weight in chunks:
            output = self.sentiment_classifier(
                chunk_text,
                truncation=True,
                max_length=self.model_max_tokens,
            )
            item = output[0] if isinstance(output, list) else output
            label = str(item["label"]).upper()
            score = float(item["score"])

            # Convert predicted class confidence into positive probability.
            positive_prob = score if "POSITIVE" in label else (1.0 - score)
            weighted_positive += positive_prob * weight
            total_weight += weight

        if total_weight == 0:
            return "Neutral"

        avg_positive = weighted_positive / total_weight
        if avg_positive >= 0.55:
            return "Positive"
        if avg_positive <= 0.45:
            return "Negative"
        return "Neutral"

    def _label_score(self, pipeline_output: dict[str, Any], target_label: str) -> float:
        """
        Extract score for a target label from zero-shot output.
        """
        labels: Iterable[str] = pipeline_output["labels"]
        scores: Iterable[float] = pipeline_output["scores"]
        lowered_target = target_label.lower()

        for label, score in zip(labels, scores):
            if str(label).lower() == lowered_target:
                return float(score)
        return 0.0

    def _as_output_list(
        self, raw_output: Any, expected_length: int
    ) -> list[dict[str, Any]]:
        if isinstance(raw_output, list):
            typed = [item for item in raw_output if isinstance(item, dict)]
            if len(typed) == expected_length:
                return typed
            if len(typed) == 1 and expected_length == 1:
                return typed
        if isinstance(raw_output, dict):
            return [raw_output]
        return [{"labels": [], "scores": []} for _ in range(expected_length)]

    def _build_sentence_reason(
        self,
        fake_probability: float,
        subjective_probability: float,
        extreme_bias_probability: float,
        sentence_text: str,
    ) -> str:
        if fake_probability >= 0.75:
            return "Potential misinformation pattern"
        if subjective_probability >= 0.65:
            return "Highly Subjective"
        if extreme_bias_probability >= 0.65:
            return "Highly polarizing framing"
        if self._contains_sensational_pattern(sentence_text):
            return "Sensationalist wording"
        return "Elevated narrative risk"

    def _contains_sensational_pattern(self, sentence_text: str) -> bool:
        lowered = sentence_text.lower()
        if "!" in sentence_text:
            return True
        return any(word in lowered for word in self.trigger_lexicon)

    def _extract_trigger_words(self, sentences: Sequence[str]) -> list[str]:
        words: list[str] = []
        for sentence in sentences:
            tokens = re.findall(r"\b[\w'-]+\b", sentence)
            for token in tokens:
                lowered = token.lower()
                if lowered in self.trigger_lexicon and lowered not in words:
                    words.append(lowered)
                if token.isupper() and len(token) >= 4 and token.lower() not in words:
                    words.append(token.lower())
                if len(words) >= 20:
                    return words
        return words

    def _weighted_average(self, items: Sequence[tuple[float, int]]) -> float:
        if not items:
            return 0.0
        total_weight = sum(max(weight, 1) for _, weight in items)
        weighted_sum = sum(value * max(weight, 1) for value, weight in items)
        return max(0.0, min(1.0, weighted_sum / total_weight))
