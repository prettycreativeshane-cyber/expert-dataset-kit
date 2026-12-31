# Contributing

Thanks for helping build a local-first dataset tool.

1. Open an issue explaining the problem, expected behavior and a fictional reproduction.
2. Keep changes small and dependency-free unless an explicit technical design justifies an additional dependency.
3. Use only synthetic or openly licensed test fixtures. Never include real chats, patient/client records, credentials, private logs or unreviewed exports.
4. Preserve the offline invariant, explicit file selection, reviewer approval, and strict export validation. Local-model proposals must be opt-in and cannot silently send data to another process or service without explicit user control.
5. Run `node --test tests/core.test.cjs` and `node --check app.js`. Test the actual local browser flow using synthetic data.
6. Document known limitations and new test coverage. Do not claim a security audit or independent verification.

Code contributions to this repository are under its MIT license. Dataset rights are separate.
