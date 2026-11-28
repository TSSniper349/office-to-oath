# Implementation plan · Playable administrative career

## Technical approach

Implement a headless TypeScript engine, schema-validated content, and a React/Vite browser. Use IndexedDB for save transactions and an accepted command log for replay. Serve the static build with GitHub Pages. Keep pack and save IDs immutable within a release.

## Constitution check

| Principle | Implementation |
| --- | --- |
| Sourced authority | Baseline manifest, rule references and acceptance tests. |
| Bounded powers | Planned commands are filtered by the same guards applied at dispatch. |
| Reproducibility | A deterministic date clock and seeded streams with stable keys. |
| Clear modeling assumptions | Fictional case files and model limitations disclosed in Reference. |
| Durable saves | IndexedDB revision checks and versioned export/import. |
| Playable increments | A complete case, cross-sector move, and two-term fixture. |

## Interfaces and data flow

Create a state from a profile and the content baseline. Enumerate available actions. Dispatch a user command or time advance through one permission and eligibility boundary. Return the next immutable state and ordered events. Persist the accepted command in a local transaction before replacing the rendered state. Reconstruct state by replay on reload. Validate incoming data before storing any replacement.

Content contains jurisdictions, employers, workflow text, source references, and explicit modeling assumptions. Government actors progress their own decision events on the simulation clock. The web screens provide views of this state and dispatch the same commands as test fixtures.

## Release

Run engine, content, type, lint, build, and browser validation before publishing. Deploy the static build and archive the matching release. Record the known limits and follow-up work in the phase record.
