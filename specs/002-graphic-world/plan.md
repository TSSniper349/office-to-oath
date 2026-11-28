# Implementation plan · Playable graphical world

## Approach

Keep the existing React application as the single owner of the current campaign, save revision, and dispatch handler. Add a graphical world as its default view. Keep the detailed screens under Control dashboard. Both views receive the same state and call the same handlers.

Map scene stations to existing actions. The graphical view gets available actions and authority reasons directly from the engine. Store the highlighted place and avatar destination as transient presentation state. Use CSS movement with a reduced-motion rule. Responsive station controls supplement the on-scene markers at narrow widths.

Use original raster dioramas for the four locations. Source illustration controls, dates, state labels, and descriptions remain real accessible controls and text. Describe authored art and constraints in the design decision.

## Constitution check

The new view exposes the same source-backed constraints and independent institutional decisions as the dashboard. It introduces no changes to the deterministic simulation or saved command schema. Browser acceptance covers view synchronization, keyboard use and a saved-career round trip.

## Delivery

Run the simulation suite, type checking, lint, production build, and browser tests. Use the existing protected-branch workflow and Pages publication. Verify the current release and v0.1.0 archive after deployment.
