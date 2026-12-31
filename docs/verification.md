# Version 0.1 verification

2026-12-31: Node v24.24.0, nine tests passed including canonical chat branch, imported approval reset, identifier detection, explicit rights/evidence/review gating, duplicate and held-case exclusions, group-separated holdout and malformed input rejection. `node --check app.js` passed.

Actual loopback UI tested: demo imports three fictional cases as unreviewed; export buttons are disabled. Reviewing the first case enables train only; reviewing a second independent case enables train and eval, with small-holdout warning. Browser downloaded one actual train and one eval JSONL; independent filesystem readback confirms separate valid ChatML records. Browser CSP forbids connections; static app contains no networking APIs. Direct file:// launch could not be verified due the browser's URL restriction, so documented tested fallback is loopback Python server. No real conversation or customer data used; no claim of legal-grade de-identification or actual model training.

GitHub repository includes generic code and fictitious examples only.

GitHub Actions CI is not enabled for the initial release; run the included tests locally.

## Version 0.2

2026-12-31: 13/13 Node tests passed including new correction detection, signal ranking, context-sensitive prompts and export-gate preservation. Actual loopback Chrome UI: loaded fictional demo; search narrowed to inventory; two independent fictional approvals unlocked train/eval; editing rationale revoked approval and disabled eval; re-approval restored both. Both JSONL files downloaded and were independently checked as distinct valid one-row ChatML records. New fictional ad-budget example rendered 80/100 priority with five targeted follow-up prompts. Screenshot in README is from this synthetic browser test. No real chat records or customer data were used. CI is not configured; no claim of external security audit or training performance.

## Version 0.3

2026-12-31: 15/15 Node tests passed. Browser test: two synthetic cases approved, one held; module export disabled before separate instruction review; after filling the five fields and reviewing, actual module JSON downloaded. Independent filesystem readback verified schema, instructions, one train/one evaluation record, held-case exclusion and license_status not_granted. Editing instructions disabled export again. No real data or model training.

## Version 0.4

2026-12-31: 22/22 automated tests pass, including mock local runtime entry with offline flag, constrained schema file, bounded temporary prompts, rejection of malformed output and no case mutations. Actual browser: synthetic suggestion file imported and rendered, scoring sort changed, training export remained disabled, editing case hid stale suggestion. Separate private draft only enabled after acknowledgement, actual JSON downloaded and independently checked (no approval/rights/evidence metadata). Eight fabricated benchmark cases, keyword baseline precision@4 = 0.50. Actual Bolt end-to-end inference and model accuracy remain unverified (local machine already using about 13 GB swap). No private data published.

## Version 0.5

2026-12-31: 31/31 automated tests pass. Chrome imported two contradictory fictional date-tagged policy cases. Approving either or both did not enable training download. Explicitly excluding the superseded fictional old policy made only the remaining approved annual case exportable; actual downloaded JSONL independently verified, no monthly answer. Restoring the old case re-held both. Source dates displayed, no automatic truth selection. Tests cover later correction resolution, conflict hold in module export, imported state reset, similar-question numeric contradictions, group-bridge dedupe and distinct contexts. Detection is heuristic and incomplete. No real data.
