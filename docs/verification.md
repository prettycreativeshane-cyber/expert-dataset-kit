# Version 0.1 verification

2026-12-31: Node v24.24.0, nine tests passed including canonical chat branch, imported approval reset, identifier detection, explicit rights/evidence/review gating, duplicate and held-case exclusions, group-separated holdout and malformed input rejection. `node --check app.js` passed.

Actual loopback UI tested: demo imports three fictional cases as unreviewed; export buttons are disabled. Reviewing the first case enables train only; reviewing a second independent case enables train and eval, with small-holdout warning. Browser downloaded one actual train and one eval JSONL; independent filesystem readback confirms separate valid ChatML records. Browser CSP forbids connections; static app contains no networking APIs. Direct file:// launch could not be verified due the browser's URL restriction, so documented tested fallback is loopback Python server. No real conversation or customer data used; no claim of legal-grade de-identification or actual model training.

GitHub repository includes generic code and fictitious examples only.

GitHub Actions CI is not enabled for the initial release; run the included tests locally.
