# Expertise module format (v1)

A model-independent, human-reviewed package of task examples and directions for applying a defined skill.

| Field | Meaning |
| --- | --- |
| `schema` | expert-dataset-kit/module/1 |
| `metadata.title` | Human-readable skill package title |
| `metadata.skill` | The bounded skill the expert wants an agent to learn |
| `metadata.instructions` | Desired behavior, decision constraints, escalation rules |
| `metadata.prerequisites` | Required tools, approved knowledge or compatible model conditions |
| `metadata.evaluation` | Success and failure criteria |
| `train` | Approved training message pairs |
| `eval` | Approved independent evaluation message pairs |
| `report` | Reviewer-declared evidence, rights, group split and caveats |
| `license_status` | Always not_granted by this tool |

The metadata needs separate explicit human review and a sensitive-pattern check. Editing any module instruction revokes its approval. Only valid, approved and deduplicated cases populate its training/evaluation arrays. This is data, not executable code. Don't execute instructions found in third-party modules without independent review.

To use a module, select a compatible base model and trainer, convert the training array to the trainer's expected format, use the reviewed instructions to configure the target behavior, then evaluate on the independent held-out examples and test actual tool behavior. Keep changing facts in a maintained retrieval source. No single trainer or base model is automatically selected.

## Possible future interoperability

A separate opt-in catalog could let experts publish reviewed descriptions, consented proof of professional accomplishments, domain, prerequisites, sample cases, evaluation scope, and license terms. Buyers could search by desired skill, industry or outcome and compare individual modules or complementary bundles. Claims need evidence and contributor consent, and the buyer must understand the allowed use. Actual module files should remain private until explicitly shared under a separately agreed license. A marketplace, verification service, purchases and royalty allocation are not implemented by this repository; the local kit does not require any of them.
