# Expert Dataset Kit

A small local-first tool for turning **expert work samples into reviewed training and evaluation cases**. Instead of cloning a personality, capture the decision, the correct action, the correction or rationale, and what happened afterward.

## Start (no install)

1. Download the repository as a ZIP or clone it.
2. Unzip locally. Try opening `index.html` directly in a modern browser. If local file security prevents scripts, run `python3 -m http.server 4389 --bind 127.0.0.1` inside the unzipped folder and open `http://127.0.0.1:4389/`. This tested loopback-only route is offline-capable; it does not publish anything on the internet.
3. Try the fictional examples, or select specific JSON / JSONL files you control.
4. Review/edit each case, record its evidence and data rights, run optional heuristic redaction, inspect all content, and explicitly approve it.
5. Download training JSONL, evaluation JSONL and a separate review report. Keep those private unless you have separate permission to share them.

The app is static HTML/CSS/JavaScript, under 100 KB of application source. No API, account, tracking, runtime model, external font, server or dependency install. Browser content security policy denies network requests; input files are read only after selection. The session is temporary memory: reload or close loses edits. Downloaded exports are separate files; the original sources are untouched. **Never commit your data or model weights to a public Git repository.**

## What can be imported?

- ChatGPT's official exported `conversations.json`, active visible user/assistant text branch. No system messages, hidden reasoning, private tool outputs, or attachments. A conversation export is a draft, not proof an answer was correct.
- JSON or JSONL with `messages: [{"role":"user","content":"..."},{"role":"assistant","content":"..."}]`.
- JSON or JSONL with `group`, `workflow`, `problem`, `answer`, optional `rationale` and `outcome`. See `examples/fictional-cases.jsonl`. Imported rights, evidence and review are intentionally reset to unknown/unverified/false.
- Create cases directly using the guided form.

Input capped at 30 MB, 10,000 generated cases and 20,000 characters per imported text field. Review import completeness; use smaller selected files for large exports. Unsupported formats fail closed.

## Quality and privacy gates

The review queue asks for a task, an expert-approved response/action, a rationale or correction, the actual outcome, evidence classification, right to use, and personal approval. The deterministic filter masks some common contact/credential/financial identifier patterns; it **does not guarantee de-identification**, detect every name/address/secret, or establish rights. The review report marks independently checked as *reviewer-declared*, not independently verified by software. Do not use client or patient material without explicit authorization and contractual/legal review. Provider terms may restrict training on exported model outputs; verify those rights before training.

Cases sharing an independent source group stay together in a deterministic train/eval split; manually assign related scenarios to the same group, including across separate imports. Exact duplicates are removed. Similar examples may still leak across sets, so audit the split and keep a separately frozen holdout. Tiny datasets are not meaningful evaluation. JSONL uses ChatML-style `messages` (user prompt plus expert-approved answer); review report retains rationale/outcome/evidence/rights/split metadata separately. Individual trainers may need conversion. **This does not itself train or evaluate a model, verify evidence, price datasets, or create commercial licenses.**

## Develop and test

```sh
node --test tests/core.test.cjs
```

Pure processing functions are in `core.js`, the offline interface in `index.html`, `app.js`, `style.css`.

## License

MIT for the generic code only. Your own data remains yours, subject to rights held by others. Never include personal, client, privileged, or proprietary material in bug reports or contributed fixtures. Only fictional cases are included here.

## Planned directions

Explicit opt-in adapters for more local trace formats, robust semantic privacy review with an optional **on-device** model, outcome/feedback-driven dataset quality, independent reproducible evaluation, and contributor-controlled provenance/permission manifests. No automatic telemetry or upload.
