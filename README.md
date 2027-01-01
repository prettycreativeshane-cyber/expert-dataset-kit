<div align="center">

# Expert Dataset Kit

**Turn your decisions into training data. Own the result.**

An offline workbench for discovering, reviewing, and exporting high-value examples of how experts make decisions.

![Version](https://img.shields.io/badge/version-0.6.0-19261b)
![License](https://img.shields.io/badge/license-MIT-19261b)
![Runtime](https://img.shields.io/badge/runtime-vanilla_JS-19261b)
![Privacy](https://img.shields.io/badge/privacy-local_only-19261b)

[Quick start](#quick-start) · [How it works](#how-it-works) · [Data formats](#data-formats) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md)

</div>

![Screenshot of the v0.2 local decision-discovery workbench with synthetic examples](docs/workbench-demo.jpg)

*Decision discovery shown with fictional examples; v0.3 added expertise modules; v0.4 added experimental local-model suggestions; v0.5 added contradiction safeguards. Version 0.6 keeps decision boundaries and review-only restrictions with imported cases.*

## Why this exists

A conversation export is not a dataset. It contains repetitive requests, mistakes, revisions, and potentially confidential information. The valuable part is often what an expert decided, what they corrected, why it mattered, and what happened next.

Expert Dataset Kit helps turn voluntarily selected examples into independently reviewable training and evaluation records. It is built for operators, independent professionals, researchers, and small teams who want to preserve specialized know-how without sending their work to another service.

**Private by design:** no account, model API, telemetry, uploads, dependency install, or automatic background capture. The core application is static HTML, CSS, and JavaScript. The application does not request remote resources. Your browser's session memory is temporary; download reviewed exports explicitly before closing.

## What you can do

| Capability | What it does |
| --- | --- |
| Selective import | Import visible conversation pairs, ChatML, JSONL, or a manually entered case. |
| Discover | Transparent local ranking surfaces potential corrections, decision rules, trade-offs, measurements, outcomes, and reusable workflows. |
| Decision boundaries | Record when to stop, what to verify, what remains unknown and how one changed fact affects the response. |
| Guided review | Context-sensitive questions about the decision, evidence, rights, missing outcome, and possible mistakes. |
| Privacy gate | Flag common sensitive patterns and allow manual redaction and review. |
| Contradictions | Hold competing answers, compare source dates and later corrections, retain excluded history locally. |
| Rights and evidence | Record explicit reviewer-declared rights, evidence type, and approval. Imported records cannot approve themselves. |
| Export | Train and evaluation JSONL, plus a separate provenance review report. |
| Expertise modules | Package an intended skill, human-authored instructions, prerequisites, evaluation criteria and reviewed examples into a portable JSON file. |
| Holdout | Group-based deterministic split; exact duplicate removal; small-sample warnings. |

The default discovery assistant uses **explainable local rules**. An experimental optional local-model companion accepts a locally installed GGUF model to suggest advisory rankings and follow-up questions; see [local model review](docs/local-model-review.md). It cannot establish expertise, correctness, market value, ownership, or independently verify evidence. It is designed to help a human ask better questions and decide what belongs in a dataset.

## Quick start

1. [Download the source ZIP](https://github.com/prettycreativeshane-cyber/expert-dataset-kit/archive/refs/heads/main.zip) and unzip it, or clone:

   ```sh
   git clone https://github.com/prettycreativeshane-cyber/expert-dataset-kit.git
   cd expert-dataset-kit
   ```

2. From the folder, run:

   ```sh
   python3 -m http.server 4389 --bind 127.0.0.1
   ```

   Open **http://127.0.0.1:4389/** in a modern browser. This serves the files to your own device only. Opening `index.html` directly may also work, depending on browser file-security settings; the loopback route is the tested path.

3. Press **Try fictional examples** or import `examples/decision-traces.json`. The fictional ad-budget correction should rank ahead of the simple notebook question. Select a case and inspect the discovery signals.
4. Answer the suggested questions. Put the actual approved action in **Correct response or action**; don't treat the chatbot's output as expert truth. Choose evidence and data rights, redact common identifiers, and personally review.
5. Download `train.jsonl`, `eval.jsonl` (when independent groups permit it), and `review-report.json`.

6. Optionally open **Package an expertise module** and describe the target skill, behavior/instructions, required tools/knowledge, and evaluation criteria. Review the instructions, then download a single `expertise-module.json` containing the approved training and evaluation examples and report.

The server can be stopped with Ctrl+C. No source file is modified and no reviewed material is sent anywhere.

## How it works

```mermaid
flowchart LR
    A["User-selected work"] --> B["Visible text pairs / guided cases"]
    B --> C["Local decision discovery"]
    C --> D["Human correction and evidence"]
    D --> E{"Rights, privacy and review gates"}
    E -->|Hold| D
    E -->|Approve| F["Grouped split + exact dedupe"]
    F --> G["Training JSONL"]
    F --> H["Evaluation JSONL"]
    F --> I["Review report"]
```

### Discovery vs. approval

Discovery assigns a capped heuristic priority score based on observable text signals. It identifies a later possible correction without replacing the earlier response or assuming the correction is factually right. Suggested follow-ups help the expert fill in the missing response, rationale, outcome, evidence, rights and review. Scores steer the review queue; they never decide export eligibility.

Quality is context-specific. A short, high-value decision may score low; a long irrelevant conversation may score high. Inspect the source and calibrate your own process. See [the discovery rubric](docs/discovery.md) for exact signal weights and limitations.

### Resolve incompatible claims before training

Potentially contradictory active cases are held out of every training, evaluation and module export. Review the dates, compare the claims, and verify the policy; explicitly exclude superseded cases or make differing contexts clear. Newer is not automatically correct. The [contradiction review guide](docs/contradiction-review.md) explains detection limits and the process.

### Example: from trace to case

**Raw trace (fictional):** "Should we increase ad spending?" → "Increase if clicks rise." → expert correction: "Never optimize for clicks alone."

**Reviewed example:** "Compare verified paid visits and margins before increasing spend."
**Rationale:** clicks are an intermediate signal, not collected revenue.
**Outcome:** not observed; assess after a measured test.
**Evidence:** fictional, reviewer-declared.
**Rights:** fictional, owner-reviewed.

The training export contains the approved task/answer. The separate review report retains context about the correction, result, evidence and rights. The tool does not invent a measurement or automatically approve the example.

## Expertise modules: portable skill packages

Think of a module as an instructional package for a specialized agent. It combines curated demonstrations with the intended skill, preferred decision rules, prerequisites (such as tool access or maintained knowledge), and evaluation criteria. It is **not** instant model mastery, an executable agent, a model weight file, or a universal fine-tuning recipe.

The exported JSON is model-agnostic. Use its training examples with a compatible trainer, keep evaluation examples held out, and apply the reviewed behavior instructions when configuring the resulting agent. Benchmark before and after. The package is private unless the owner explicitly shares it, and it grants no license. See [module specification](docs/expertise-module.md).

## Data formats

Supported input:

- ChatGPT `conversations.json`: active visible user/assistant text branch. No system messages, private reasoning, tool outputs, or attachments.
- ChatML-style JSON or JSONL: `{"messages":[{"role":"user","content":"..."},{"role":"assistant","content":"..."}]}`
- Case JSON or JSONL: `group`, `workflow`, `problem`, `answer`, optional `rationale` and `outcome`.
- [Review-only JSON or JSONL](docs/decision-context.md) for inspection without export. Try the [fictional print job](examples/review-only.json). The outer envelope carries the restriction. Keep it intact.
- Manual guided cases. Expand **Decision boundaries and evidence** to add supporting context.

See [fictional cases](examples/fictional-cases.jsonl) and [decision traces](examples/decision-traces.json). Input is capped at 30 MB per file, 10,000 generated cases per file, and 20,000 characters per imported field. Review completeness and use smaller batches to keep your browser responsive. All imported records start unreviewed with unknown rights and unverified evidence.

**Training and evaluation output (illustrative):**

```json
{"messages":[{"role":"user","content":"What should inform an ad budget change?"},{"role":"assistant","content":"Compare verified paid visits and margins before increasing spend."}]}
```

Cases in the same independent source group stay together, including groups bridged by exact duplicates. Similar or overlapping cases may still leak across groups, especially when imported multiple times. Manually consolidate related source groups and maintain a frozen evaluation set. Trainer-specific format conversion may be necessary. For downstream training, see [dataset workflow](docs/dataset-workflow.md).

## Privacy and limitations

- The app's content security policy blocks network requests; no third-party scripts, fonts, model calls or tracking.
- Only explicitly chosen files are read. Session content lives in browser memory; downloaded files stay on your own filesystem.
- Pattern redaction covers some common identifiers. **It is not anonymization** and may miss names, contextual clues, trade secrets or sensitive information.
- You must have rights to use the materials, including any third-party information, and verify relevant provider terms. Data rights and evidence are reviewer assertions, not legal or factual verification by the application.
- No automatic collection, model training, independent fact verification, license creation, dataset valuation or resale. Do not commit private exports to GitHub.

Read [SECURITY.md](SECURITY.md) for threat boundaries and safe handling.

## Development

Runtime: modern browser. Tests: Node.js with its built-in test runner.

```sh
node --test tests/*.test.cjs
node --check app.js
```

| File | Responsibility |
| --- | --- |
| `core.js` | Import, redaction, decision discovery, validation, split, export |
| `app.js` | Local review queue, question prompts, file selection and downloads |
| `index.html`, `style.css` | Offline workbench and responsive layout |
| `scripts/` | Optional offline model companion and synthetic ranking benchmark |
| `examples/` | Fictional fixtures; no real personal or client data |
| `tests/` | Reproducible correctness and privacy-gate unit tests |
| `docs/` | Design, scoring rubric, downstream use, verification |

See [release notes](CHANGELOG.md), [architecture](docs/design.md), and [verification](docs/verification.md). Local test coverage is not a security audit. Repository CI is not configured; run the documented checks locally.

## Roadmap

- **Now:** explicit local import, explainable discovery, guided review, gated export, portable expertise modules.
- **Next:** validate the experimental on-device model companion against independent human-labeled examples, measure response quality and resource use, and improve the workflow; no remote inference requirement.
- **Later:** richer provenance manifests, dataset calibration and local evaluation adapters; opt-in interoperability for owner-approved licensing. The private workbench stays usable without a marketplace.

## License and contributions

MIT applies to this generic software, not to any personal or proprietary data you import. Contributors must use synthetic or properly licensed fixtures. See [CONTRIBUTING.md](CONTRIBUTING.md) and [LICENSE](LICENSE).
