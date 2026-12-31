# Optional local model review (experimental)

The browser workbench works without a model. An optional companion can ask a trusted locally installed llama.cpp model to suggest a priority, reason and targeted follow-up questions for selected drafts. This path is experimental: unit tests and synthetic sidecar integration pass, but a real Bolt inference benchmark is pending. Do not use it to establish factual correctness, evidence, rights, or whether a case should be approved.

## Setup

Use a compatible local GGUF model and a recent trusted llama.cpp CLI supporting offline mode, schema-constrained output, single-turn generation and the documented flags. Follow the model license. No weights are bundled or downloaded by this tool. Size model/context for your device; avoid loading a model during memory pressure.

1. Explicitly review a selected draft and save it using **Optional local model review → Download selected case for local review**, or create a small case JSON/JSONL containing at most eight selected examples. Do not use client, employee, patient or other confidential material without permission. These drafts are unapproved; they are not training data.
2. From the repository, run (substitute paths that exist on your device):

       node scripts/review-local.cjs --input "$HOME/Downloads/local-review-case.json" \
         --model "/path/to/local-model.gguf" --output "$HOME/Downloads/review-suggestions.json" \
         --acknowledge-local-review

3. Inspect the suggestion file. Open the same original case in the workbench and select **Import local suggestion JSON**. Matched suggestions appear separately from the rule-based results. Sort the queue by imported model priority or switch back at any time.
4. Review suggestions manually. Editing case text invalidates the matching token. Nothing in this file can approve training data or grant rights.

The command reads only the supplied file, checks text size, masks common sensitive patterns before a bounded model prompt, launches a local executable with offline mode and no shell, validates strict JSON, and creates a new output file. The temporary local prompt is permission-restricted and removed on normal exit; a crash may leave temp files. The model has no tools or network calls initiated by this code. Offline mode is not an OS network sandbox: use a trusted build, model and computer, and optionally enforce network isolation yourself. Model output is untrusted, may repeat private context or invent information, and must be reviewed before export or sharing.

Keep draft, suggestions and exports outside the repository. Case matching tokens are only for stale/mismatch detection, not cryptographic identities or consent. Do not post these privately derived keys or prompts publicly.

## Synthetic benchmark

       node scripts/benchmark.cjs

The eight fictional cases include four decision-rich examples and four low-value cases, some engineered to fool keywords. Baseline precision@4 is 0.50 (two of four top ranks). To measure the model, use the local command with `examples/semantic-benchmark.json` and a new local output path, then run `node scripts/benchmark.cjs /path/to/suggestions.json`. The rubric is a small smoke test, not a generalization or efficacy claim. No model result is claimed until actual inference runs.

Use a larger independent, human-labeled evaluation with varied domains, languages, adversarial phrases and ambiguous cases before choosing a model. Compare ranking precision, question usefulness, invalid-output rates, latency and peak memory. Keep rule-based review as a fallback.
