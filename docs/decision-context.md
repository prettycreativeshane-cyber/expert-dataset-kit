# Reviewing a decision in context

Open the local app and import the [fictional print job](../examples/review-only.json). Choose **Review only** in the queue. Inspect the conflict and expand **Decision boundaries and evidence**. Change the approval status in the scenario and ask the reviewer what action would change.

## Two import paths

Use an ordinary case when the reviewer may consider it for a dataset. Each optional field below accepts up to 20,000 characters. Approved case notes go into the private review report and the report inside an expertise module. The training and evaluation messages still contain only the task and answer.

| Field | Reviewer prompt |
| --- | --- |
| stopWhen | When should the operator pause or escalate? |
| verifyWith | Which record would demonstrate completion? |
| unknowns | What evidence is missing? |
| expertQuestion | What should a domain expert clarify? |
| changedFact | Which assumption changes in the alternate scenario? |
| changedResponse | How does the correct decision change? |

Fill both variation fields or leave both empty. These variations are coaching examples and share information with the original. Keep independent evaluation cases separate.

When an upstream reviewer spots a disagreement, add a nonempty string named `sourceConflict` to the ordinary case. The app requires a new resolution note and manual confirmation. Imported approval and resolution claims have no effect. The original conflict text is visible during review and excluded from exports. Do not include identifiers in that text.

## Inspection only

For a restricted case, use a separate envelope per line of JSONL or a single JSON object.

```json
{"schema":"expert-dataset-kit/review/1","sourceConflict":"The order and proof differ.","case":{"group":"sample","workflow":"Prepress","problem":"Which version is current?","answer":"Confirm the signed proof.","verifyWith":"Check the revision number."}}
```

Keep the conflict on the outer envelope. The nested case accepts ordinary case fields. Older versions of the kit reject this envelope as unsupported. A plain record can also set `reviewOnly: true` in v0.6 or later, but older clients can ignore that flag. Prefer the envelope.

Restricted rows are skipped by training, evaluation, provenance and module exports. Held counts can still include them. Other eligible rows in a mixed batch can export. Resolving a conflict, editing a field or restoring an excluded case leaves the restriction in place. Restricted cases stay out of the optional model review path as well. Changes are temporary and disappear when you close the page.

These controls govern this app only. A local file can be copied, modified or opened elsewhere. Limit access, minimize the original text and check permissions independently. No file format authenticates an approval or grants usage rights.
