# Changelog

## 0.6.0

- Keep stop conditions, verification steps, open questions and changed-fact exercises in review reports.
- Add an inspection-only envelope, a dedicated queue filter and a fictional example. The restriction applies to dataset exports, module contents and the local-model companion.
- Hold declared source conflicts for human resolution even when no competing example is present in the import.

## 0.5.0

- Hold competing answers to identical and some similar tasks across imports, including previously approved cases.
- Show source dates and possible later corrections, require a reviewer resolution, or exclude superseded/uncertain cases locally.
- Prevent exact duplicate bridges between source groups from separating related cases across training and evaluation.
- Add fictional contradiction fixture and browser verification.

## 0.4.0 (experimental semantic reviewer)

- Optional offline GGUF/llama.cpp review companion with bounded selected input, strict response validation and no case approval.
- Private draft export, explicit model suggestion import, separate semantic priorities, stale-content matching and review gates.
- Eight synthetic benchmark cases and precision-at-four baseline. Actual model inference benchmark pending.

## 0.3.0

- Export reviewed cases as a model-agnostic expertise module with skill description, behavior instructions, prerequisites and evaluation criteria.
- Separate human review of instructions; edits revoke approval. License status explicitly not granted.
- Added module specification and actual browser-download verification.

## 0.2.0

- Local prioritization by corrections, decision rules, trade-offs, measurable outcomes and repeatable workflows.
- Detect possible follow-up corrections without changing or approving original responses.
- Context-aware review prompts, searchable and sortable review queue, visible signal breakdown.
- Fictional decision trace example and documented scoring rubric.
- Preserve explicit rights, evidence, privacy and human-review export boundaries.

## 0.1.0

- Initial fully local static workbench: visible-text import, guided cases, heuristic redaction, reviewed export and group-based holdout.
