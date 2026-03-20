# TruthLens AI Microservice (FastAPI + Transformers)

## Run

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn main:app --host 0.0.0.0 --port 8001
```

## Endpoint

- `POST /api/v1/ml/analyze`
- `GET /api/v1/ml/metrics`

Request:

```json
{
  "text": "Full article text..."
}
```

Response:

```json
{
  "fake_news_probability": 0.85,
  "bias_label": "Center",
  "clickbait_score": 0.6,
  "sentiment": "Negative"
}
```

## Model Evaluation

```bash
python evaluate_model.py --dataset data/sample_eval.csv
```

Outputs:

- `metrics.json`
- `confusion_matrix.png`
