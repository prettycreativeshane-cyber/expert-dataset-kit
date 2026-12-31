# Decision discovery

The local rule engine suggests which cases deserve expert review first. It does not certify a dataset, evaluate a person's competence, or evaluate factual correctness.

| Observable signal | Points |
| --- | ---: |
| Possible correction in a subsequent visible user message | 28 |
| Correction language in the case | 18 |
| Conditional decision rule or boundary | 20 |
| Trade-off / alternative / risk | 14 |
| Quantified measurement language | 16 |
| Outcome-like language | 12 |
| Repeatable workflow language | 10 |

Score is capped at 100, sorted descending, with stable input order for ties. Signals overlap intentionally; no calibrated probability is implied. False positives and negatives are expected. A prior answer with a later possible correction remains a draft. No prior response is silently replaced or labeled correct.

The question panel selects templates using the missing fields and observed signals. It guides experts toward testable decision rules, counterexamples, objective measurements, evidence labels and usage rights. This is deterministic, not an LLM. The privacy flag uses the redaction detector. Neither a score nor a question changes any review gate.

Review the top examples and a random sample of low-ranked examples. Compare against your own quality rubric before training. If your domain or language uses different terms, adjust signals and test on fictional fixtures; the current text patterns target English.

The optional experimental local-model companion produces advisory suggestions only and cannot override export checks. See [local review](local-model-review.md) for the benchmark and privacy boundaries. Real-model inference tests are pending.
