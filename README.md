# Office to Oath

A single-player administrative life simulation. Start at a federal desk, shape your career and household, and see whether you can serve two full elected terms as President.

[Play Office to Oath](https://tssniper349.github.io/office-to-oath/) · [Versioned builds](https://github.com/TSSniper349/office-to-oath/releases)

Play in the illustrated world by selecting a station in the workplace, at home, or at civic hall. Open **Control dashboard** for detailed decisions, records, and sources. Both views share one career and save. [Visual design decision and artwork](specs/002-graphic-world/design.md)

The early access game includes federal, state, city, and fictional private roles in Philadelphia, Chicago, and Denver. It includes a seeded headless simulation, browser-local saves, a federal organization index, and a sourced game reference. See the [phase record](docs/roadmap.md) for playable coverage and the remaining fidelity work.

## Play and develop locally

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. To check a change, run:

```sh
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

New contributors and agent sessions should start with the [agent guide](AGENTS.md) and [engineering workflow](docs/operating-guide.md). The initial [feature spec](specs/001-playable-career/spec.md) records the early access requirements.

The Capitol photo is a work of the Architect of the Capitol, in the U.S. public domain. [Image source and credit](https://commons.wikimedia.org/wiki/File:United_States_Capitol_-_west_front.jpg)
