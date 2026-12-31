# Expert Dataset Kit — design, 2026-12-31

The owner requested a small open-source local-first tool that people download and use on their own computer to collect, organize and turn their own professional activity into valuable datasets. Data never goes to a server. This first release is a no-build browser application: open the downloaded index.html, pick specific text/JSON files, and create editable examples. No automatic discovery, screen recording, background capture, telemetry, API access, training, web service, or marketplace.

## Core
- Capture explicitly selected ChatGPT conversation exports (canonical active branch of user/assistant text only), neutral JSON/JSONL case records, or guided manually written cases. Never read hidden reasoning, tool outputs, system instructions or attachments.
- Draft case = workflow, problem, example answer/action, human correction/rationale, claimed outcome, evidence category, rights declaration, source grouping. Imported records are drafts; do not mistake AI output for expert decision or verified result.
- Heuristic local scanning/redaction of common contacts/secrets/card-like identifiers. It is not anonymization; names/locations and context may remain. User must inspect and edit fields, attest rights and review, and explicitly approve. Credentials and detectable identifiers block export.
- Reject empty or unsupported malformed records; drop hidden or non-text content. No raw source files persisted by tool; review workspace memory only, optional explicitly downloaded reviewed dataset.
- Deduplicate exact normalized prompt+answer; keep cases sharing source/workflow group in same split. Holdout by group; warn when insufficient groups for meaningful split. Export approved cases only as ChatML JSONL and separately a provenance/quality report without raw source paths. No API or automatic uploads. User owns exported data, responsible for separate redistribution rights and provider terms.
- Include fictitious fixtures, reproducible Node tests, browser static source, documentation, no remote scripts/fonts.
- Publish generic code only after checks; proposed permissive MIT license, not a license for user datasets. No private PCC data, credentials, customer examples, or private infrastructure.

## v0.2 decision discovery

Pure `analyzeCase` and `rankCases` functions derive transparent priority signals and targeted review questions. Import flags possible later corrections on preceding visible pairs without replacing answers. The UI shows searchable, sortable top candidates and lets reviewers focus the relevant field. Detection is local only, and cannot change the evidence, rights or review approval state. See [rubric](discovery.md).
