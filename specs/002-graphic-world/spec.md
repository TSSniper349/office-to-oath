# Feature specification · Playable graphical world

**Feature** 002 · **Status** Scoped for implementation

## User scenarios and testing

### US1 · Play work through the illustrated world

A player enters an illustrated workplace, selects a station, sees their character move there, and reviews the actions the station offers.

1. Given a new career, the workplace is the first view. The desk shows the current case and an authorized first action.
2. Given a reviewed case, the desk reflects the next step. Waiting and closed cases show their current status and next event.
3. Given a supervisor-only decision, the world shows the authority limit. Only the existing engine can accept a recommendation, record a decision, or advance time.

### US2 · Move between the world and the control dashboard

A player switches from the world to the existing dashboard for detailed casework, career, household, campaign, governing, and reference. On returning, the world reflects all accepted dashboard actions.

1. Complete one step in the scene and confirm it on the dashboard.
2. Complete another step in the dashboard and confirm it in the scene.
3. Reload or import the existing career and confirm the date, progress, and household state.
4. While a place is still available, return from the dashboard to the same selected station.

### US3 · Visit the places that fit the career

A player can visit home for household actions and civic hall for jobs and campaigning. The executive office opens when the player takes office. Stations work using the pointer, touch, or keyboard. Unavailable commands explain why they are unavailable. A concluded career remains viewable.

### Edge cases

- If the player loses a position or leaves office while on the associated scene, select an available destination.
- If a case is closed, no open-case command appears.
- Navigation and animation leave history and persistence unchanged. A rejected command produces no successful world action.
- Reduced motion settles the character directly at the station. Scene navigation works on a narrow screen.

## Requirements

- **FR-001** Start in the graphical world and allow switching to and from the control dashboard from either view.
- **FR-002** Show a controllable character at selectable places in illustrated workplace, home, civic, and executive settings.
- **FR-003** Derive station status, actions, current location, and current date from the player’s career state. Route choices through the existing rule engine and persistence path.
- **FR-004** Preserve access to the dashboard, date controls, career record, and save tools.
- **FR-005** Continue existing saved careers and share a single history between views.
- **FR-006** Provide labeled controls, focus visibility, an action list associated with the selected station, and reduced-motion support.

## Success criteria

- **SC-001** Complete the opening grant file using both views in one run and see the same saved outcome after reload.
- **SC-002** Select home and civic stations, take an available household action, and see the changed capacity on the dashboard.
- **SC-003** Navigate and act using a keyboard and at 390 CSS pixels without horizontal page scrolling.
- **SC-004** Continue a v0.1.0 save without updating its format, content ID, or simulation version.

## Assumptions

The first style is a changeable, illustrated 2.5D isometric view. Players move between stations. Locations are fictional visual representations that reflect the player’s current employer and government status. The initial graphical scope covers the ordinary work, career, home, campaign and governing decisions represented by the existing simulation.
