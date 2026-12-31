# From reviewed cases to an evaluation-ready dataset

1. Decide the model task (e.g., route service requests) and define success and boundaries.
2. Select only work examples you have rights to use; exclude confidential material and personal identifiers. Include failures and corrections.
3. Use discovery to narrow review. Write explicit task and expected response, decision rule, actual observed outcome (or say not observed), and evidence category. Include edge cases and when to escalate.
4. Keep related examples in the same group. Review the complete case, including context-based identifiers missed by automatic filters.
5. Export privately. Inspect JSONL and report. Remove overlapping examples across groups and maintain a separately frozen holdout.
6. Benchmark the base model on the frozen holdout. Convert the train file to that model's supported format and use a trainer compatible with your hardware and model license.
7. Compare the trained model against the unchanged holdout using human-approved criteria, safety checks, latency, and resource use. Record misses; improve training examples without training on the holdout.
8. Only release or license data with separately documented rights and authorization, verified claims, explicit intended use and retention requirements. This kit does not grant those rights.

Do not interpret a discovery score as a price, proof of expertise or performance guarantee. Keep current business facts in a separate, maintained knowledge source rather than assuming fine-tuning updates them.
