## Why Precision and Recall Matter More Than Accuracy in Fake News Detection

In fake-news classification, datasets are often imbalanced (many more legitimate articles than fake ones).  
Because of that, **accuracy alone can be misleading**. A model can look "accurate" while still missing harmful fake content.

- **Precision (for the "fake" class)** answers:  
  "When the model flags something as fake, how often is it actually fake?"  
  High precision reduces false accusations of legitimate journalism.

- **Recall (for the "fake" class)** answers:  
  "Out of all truly fake items, how many did the model catch?"  
  High recall reduces dangerous misses where misinformation slips through.

- **F1-score** balances both precision and recall, giving a practical single metric for operational tuning.

For TruthLens, recall is critical for public safety, while precision is critical for user trust and fairness to real sources.
