# Feature specification · Playable administrative career

**Status** Early access scope · **Created** 2026-11-28

**Tracking** Feature 001 pending live Jira linking

## User scenarios

### US1 · Learn the first federal job

As a junior grants analyst, I can review the case, request missing records, and submit a recommendation so the designated official can decide.

**Independent test** Start in Philadelphia, process one grant, and reload after the decision.

1. Given a new intake, reviewing the case opens the information request. An attempt to issue the final decision is blocked with a reason.
2. Given an information request, advancing time brings the applicant’s response. A recommendation allows the official to schedule a decision.
3. Given a completed case, reloading reproduces the disposition and the service points.

### US2 · Sustain a household and move between employers

As someone whose work and life change over time, I can balance care and career actions, apply across regions and sectors, and resume work after a separation.

**Independent test** Wait for a project term to end, accept a private job, and later return to federal service. Confirm that the household, time, and service record persist.

### US3 · Pursue two completed presidential terms

As an eligible player, I can seek a party nomination, run in the general election, govern, and seek a second elected term.

**Independent test** Play one seeded case to the end of both terms. Retire during a separate fixture's first term and verify zero completed terms.

### US4 · Inspect provenance and keep a career

As a player, I can inspect the organization directory and source register, export a career, and reopen it on a compatible build.

**Independent test** Search the directory, export the active run, and import it into another browser context.

## Functional requirements

- **FR-001** A new run starts in a junior federal role in one of the three supported regions.
- **FR-002** Only role-appropriate commands advance work. The player can inspect blocked command reasons and relevant deadlines.
- **FR-003** A single simulated calendar powers case updates, employment, budget and household events, eligibility, and elections.
- **FR-004** Each region includes federal, state, city, and fictional private employers with casework. Job changes preserve one continuous career and household.
- **FR-005** The campaign applies eligibility, nomination, election counting, and term rules. Each completed term is credited at the constitutional transition.
- **FR-006** The governing chapter models independent agency, Congress, Senate, and court actions. The player can set policy priorities, request funding, and submit nominations.
- **FR-007** Saves record the versions, profile, seed, and accepted commands. Repeat play with the same inputs reproduces the same history.
- **FR-008** The model shows source citations, a dated baseline, jurisdiction, and assumptions. The directory presents government listings as index coverage.
- **FR-009** Players can complete core browser flows on desktop and mobile with labeled controls and keyboard navigation.

## Success criteria

- **SC-001** Complete a work case and reload without losing its state.
- **SC-002** Demonstrate a career transition across sectors in three launch regions.
- **SC-003** Reproduce a complete two-term campaign and a defeat or partial term with fixed seeds.
- **SC-004** Confirm that invalid commands and incompatible save files are rejected before persistent state changes.
- **SC-005** Pass content validation, type checking, engine checks, a production build, and browser checks.

## Model boundaries

Early access models twelve defined jobs and selected executive procedures. The party, personnel, and institutional paths are representative and documented in the reference. The roadmap tracks statutory coverage expansion, deeper local procedures, formal federal retention and placement, and complete federal inventory reconciliation.
