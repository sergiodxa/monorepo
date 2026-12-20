# Implementation plan

How the accepted designs get built: who builds each, in which order, and the rules every
session follows while several of them change the engine in one checkout at once. Each
record's own "Implementation plan" section lists its steps; this page orders them.

## Order

| Wave | Session             | Builds                                                                           | Starts when                                           | Status                                                                                                                                                             |
| ---- | ------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1    | civitas-experiments | ADR-025 system ownership and tick phases                                         | now (diagnostics landed in 97c569c30)                 |                                                                                                                                                                    |
| 1    | civitas-gov         | Game settings and presets (ADR-028), then policies as data (ADR-030)             | now, new files first                                  | game settings and presets landed (only `mode` acts); policies as data pending                                                                                      |
| 1    | civitas-tests       | Invariant and property tests across systems; engine versions for saves (ADR-026) | now                                                   | property tests of the accounting invariants landed (`invariants.test.ts`); engine versions pending                                                                 |
| 1    | civitas-ui          | Why? panel, sparklines, inspector reasons; then the new-game presets screen      | now                                                   |                                                                                                                                                                    |
| 1    | all design sessions | Steps that only add new files (pure modules, catalogs, data tables)              | now                                                   | land and technology: parcels, appraisal, technology, leases, land prices, bids and reliability modules landed, not yet wired; education and healthcare: see wave 2 |
| 2    | civitas-land-tech   | ADR-016 technologies, ADR-015 parcels, leases and the land market                | ADR-025 lands                                         |                                                                                                                                                                    |
| 2    | civitas-services    | ADR-033 to ADR-035 education and healthcare                                      | ADR-025 lands                                         | pure modules landed, not yet wired: qualifications, access, care, claims, schooling                                                                                |
| 2    | civitas-geo         | ADR-036 climate and water sources, ADR-040 sanitation, ADR-037 soil and deposits | ADR-025 lands                                         |                                                                                                                                                                    |
| 3    | civitas-transport   | ADR-019 to ADR-023 road graph, travel, transit, freight, utility networks        | ADR-025 lands and land-tech's developer rewrite is in |                                                                                                                                                                    |
| 3    | civitas-land-tech   | ADR-018 condition, maintenance and failures                                      | transport's road segments are in                      |                                                                                                                                                                    |
| 3    | civitas-geo         | ADR-038 floods and hazards, ADR-039 emissions                                    | ADR-018 is in                                         |                                                                                                                                                                    |
| 3    | civitas-gov         | ADR-029 institutions, ADR-031 fiscal federalism, ADR-032 regions, ADR-017 rules  | ADR-025 lands; regions after transport links          |                                                                                                                                                                    |
| 3    | civitas-experiments | ADR-026 content packs, ADR-027 developed starts and the scenario editor data     | ADR-025 lands                                         |                                                                                                                                                                    |
| —    | civitas-docs        | Documents every step as it lands                                                 | continuously                                          |                                                                                                                                                                    |

ADR-024 (vehicle fleets) stays proposed until stage 6.

## Rules while sessions share the checkout

- **Small commits on `main`**, tests first, each after `vp check apps/civitas` and
  `vp test run "$PWD/apps/civitas/"` pass, with `git commit --only <your paths>` and a
  Conventional `feat(civitas): …` subject plus release-note body.
- **Shared engine files** (`types.ts`, `world.ts`, `engine.ts`, `catalog.ts`, `commands.ts`,
  `scenario.ts`, `protocol.ts`, `host.ts`) take the smallest edit that works and are committed
  at once. Before committing one, read its `git diff`: when another session's hunks are in it,
  wait and retry rather than committing them.
- **Save versions** take the next number from `world.ts` at commit time, with a migration step.
- **New systems live in their own files**, in the phases ADR-025 defines once it lands.
- **After each step** the session tells civitas-docs what to document and civitas-ui what the
  page needs (an overlay, a panel, a setting), and runs `sdxc run bench` after adding a system.
- **Questions:** implementation is decided by the session and recorded; a gameplay doubt becomes
  a per-game setting; only product and UX questions go to the coordinator.
