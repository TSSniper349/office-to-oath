# Tasks · Playable administrative career

## Foundation

- [x] T001 Install the version-pinned Codex and PowerShell Spec Kit integration.
- [x] T002 Write the constitution, agent handoff, engineering workflow, and phase backlog.
- [ ] T003 Link the pilot Jira issue, Confluence page, spec, PR, and CI run after tenant access is verified.

## Playable release

- [x] T004 [US1] Implement and test grants intake, evidence, recommendations, and independent decisions.
- [x] T005 [US2] Implement and test household costs, time, job eligibility, separation, and reemployment.
- [x] T006 [US3] Implement sourced term and election gates and a complete two-term replay.
- [x] T007 [US3] Create independent modeled agency, budget, and review proceedings.
- [x] T008 [US4] Validate content and save data, and add locally persisted commands and an export/import path.
- [x] T009 [US4] Publish the directory and source views in the browser app.
- [x] T010 Verify the browser flows, GitHub release, and public smoke test.

## Convergence follow-ups

- [ ] T011 Verify a second release against a previously archived save and exercise a rollback.
- [ ] T012 Expand the scoped state and local work procedures, federal agency workflows, and organization reconciliation described in the roadmap.
- [ ] T013 Add primary, ballot access, and post-election procedural depth in the supported election track.

## Release handoff

- **Delivered** · Early access v0.1.0 from main commit 0abc279 with engine version 1 and content pack us-2026-11-27. [GitHub release](https://github.com/TSSniper349/office-to-oath/releases/tag/v0.1.0), [live game](https://tssniper349.github.io/office-to-oath/), [archived game](https://tssniper349.github.io/office-to-oath/releases/v0.1.0/)
- **Verified** · Type checking, lint, 11 simulation tests, three browser tests, and deployment passed. The public smoke run completed the opening grant file and recovered the saved decision after reload. The full-career fixture uses the seed test-life. [GitHub checks](https://github.com/TSSniper349/office-to-oath/actions/runs/46129462294), [deployment](https://github.com/TSSniper349/office-to-oath/actions/runs/46129466090), [pull request](https://github.com/TSSniper349/office-to-oath/pull/1)
- **Next action** · Provision the Jira project and Confluence space when the Atlassian tenant and access are available. The staged backlog and roadmap are under docs. In parallel with provisioning, the next simulation task is to research the rules in force for one federal retention and placement scenario before adding it.
