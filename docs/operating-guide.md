# Office to Oath engineering workflow

## Start a session

1. Read the root agent guide, constitution, roadmap, and active feature.
2. Open the linked Jira item and Confluence phase record when available. Verify the current branch, pending diffs, PR, and CI state.
3. Select the first unblocked task that advances the feature’s acceptance criteria. Record the issue key in the branch and PR. Use the feature ID when Atlassian provisioning is pending.

## Take a feature through delivery

| Stage | Work and evidence |
| --- | --- |
| Discover | Describe the player outcome, jurisdiction, and scope on a Jira item under the appropriate epic. Identify sources and open questions. |
| Specify | Run $speckit-specify and $speckit-clarify. Include an example of allowed behavior, an example of denied behavior when relevant, and measurable acceptance criteria. |
| Plan | Run $speckit-plan and $speckit-checklist. Decide the smallest playable slice, the engine and UI interfaces, source provenance, save implications, and how players will learn the mechanic. |
| Prepare | Run $speckit-tasks and $speckit-analyze. Link every requirement to implementation work and evidence. Move the Jira item to Ready when its dependencies are resolved or explicitly sequenced. |
| Build and verify | Run $speckit-implement. Complete independent tasks in priority order. Run type checking, lint, engine tests, the production build, and browser checks. Use $speckit-converge to identify remaining gaps before review. |
| Release | Merge the reviewed PR after CI. Create a versioned GitHub release. Verify the deployed site and update the Jira item and Confluence phase evidence with the build URL, baseline, and checks. |
| Operate | Reproduce defects by seed, versions, and accepted actions. Add a regression test, ship the scoped fix, and update the affected spec and source entry. For rollback, use a previously verified release tag and rerun the deployment smoke check. |

GitHub Pages accepts releases from the protected main branch or the configured version-tag policy. Publish tags in the vMAJOR.MINOR.PATCH format. The release workflow verifies that each tag is reachable from main, publishes a matching archive, and retains the archived URL for browser saves.

## Work with constraints and uncertainty

Use this review for a source conflict, a substantial gameplay tradeoff, a save-breaking change, or a repeated failure. One pass should end in a decision, a small verification task, or a recorded question for the owner.

1. What decision is needed and whose authority or experience does it affect?
2. Which facts are binding, which are assumptions, and what evidence could overturn either?
3. What are two plausible options? What becomes playable and what could fail with each?
4. What is the smallest authoritative source check, prototype, or test that could change the decision?
5. What did we choose, how will we verify it, and when should we revisit it?

Use source evidence for legal and institutional constraints. Exercise creativity in fictional characters, scenario conditions, and the presentation of choices. For example, a fictional reduction in appropriations can increase pressure to discontinue a grant program. A formal reduction in force requires the applicable personnel rules. The first release models a project term ending and records formal retention and placement as separate work.

## Refresh a content baseline

Record the cutoff date and the sources reviewed. Compare the Federal Register directory with the Government Manual and agency organization charts for entities touched by the release. Keep historical listings and aliases labeled. A directory listing establishes coverage in the index.

For each affected rule, check the controlling provision, amendments, applicability dates, and any relevant court order. Explain the effects in the model. Update the source register, game reference, fixtures, and coverage notes. Use a new ID when the behavior of a content pack changes. Preserve the previous matching release.

## End a session

Leave the issue or local handoff with branch or commit, completed work, checks and their outcomes, known gaps, assumptions that changed, and the next action. For work that spans sessions, include the affected content ID, engine version, and seed.
