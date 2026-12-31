# Contradictions, corrections and source dates

A conversation can contain mistaken answers, later corrections, changed policies, or two claims that are both true in different contexts. The dataset should not turn incompatible statements into equally valid training examples.

## What is detected

- Same normalized problem, different answers: all active competing cases are held, even if one was already reviewed.
- Similar English prompts with differing numeric values or negation: a bounded lexical check identifies possible conflicts. False positives and missed contradictions are expected. It is not a semantic fact checker or complete document comparison.
- A possible correction in the next visible user message: the earlier answer and a short excerpt of the possible correction are available locally. The earlier case is held until the expert supplies a safe resolution note and explicitly resolves it, or excludes it.
- Source dates from visible conversation message timestamps or optional supplied date fields are shown where available. A date is provenance, not proof a claim is true. Date alone never selects a winner.

## What to do

Import the fictional `examples/contradictory-cases.json`, then choose **Potential contradictions** in the review queue. Compare the two versions and verify the actual source (for example, the effective policy). If both versions apply, make that context explicit in each task and expected answer. If one is wrong, outdated, or too uncertain, use **Exclude this draft as superseded or uncertain**. Excluded items stay visible in this temporary session but are never added to outputs. Restoring an excluded case resets review and reopens conflicts.

For a possible later correction, document what changed and why, tick the resolution box, and separately review the complete case. Editing revokes review and correction resolution. Source dates in the exported review report are reviewer-declared or derived from original visible message metadata. No historical claim is assigned truth automatically. Raw correction excerpts from unapproved material are never exported.

## Other safeguards

- Group-related examples together. Exact duplicates linking multiple source groups now merge those groups for the split, preventing that bridge from placing related cases on opposite sides. Similar examples may still leak; manually freeze a separate evaluation set.
- Keep frequently changing facts such as fees, inventory, hours and regulations in a separately maintained current knowledge source where practical. When including time-dependent examples, date the task and verify the effective period.
- Keep reviewer-declared evidence and rights separate from actual independent verification; never invent outcomes, claim missing permission, or treat an imported chatbot answer as proof.
- Maintain local-only input and data minimization; redact and personally review identifying or confidential context. The tool is not an anonymization system, compliance certification or truth engine.
- Conflict detection only operates over cases present in the session. Imported subsets, subtle paraphrases and other languages can evade detection. Review independent sources, not just the flagged queue.

The exported train JSONL, eval JSONL and expertise-module package all use the same conflict gate. Reports count excluded and conflict-held records without disclosing their contents.
