# Implementation plan

How the accepted designs get built: who builds each, in which order, and the rules every
session follows while several of them change the engine in one checkout at once. Each
record's own "Implementation plan" section lists its steps; this page orders them.

## Order

| Wave | Session             | Builds                                                                           | Starts when                                           | Status                                                                                                                                                                                                                       |
| ---- | ------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | civitas-experiments | ADR-025 system ownership and tick phases                                         | now (diagnostics landed in 97c569c30)                 | ADR-025 complete: ownership, phases, billing periods, construction and population owners, tick lengths                                                                                                                       |
| 1    | civitas-gov         | Game settings and presets (ADR-028), then policies as data (ADR-030)             | now, new files first                                  | game settings and presets landed (only `mode` acts); policies as data landed (the economy reads tariffs after ADR-025)                                                                                                       |
| 1    | civitas-tests       | Invariant and property tests across systems; engine versions for saves (ADR-026) | now                                                   | invariant harness landed (`invariants.ts`, `sdxc run invariants`); engine versions landed (ADR-026 step 6, ADR-043)                                                                                                          |
| 1    | civitas-ui          | Why? panel, sparklines, inspector reasons; then the new-game presets screen      | now                                                   |                                                                                                                                                                                                                              |
| 1    | all design sessions | Steps that only add new files (pure modules, catalogs, data tables)              | now                                                   | pure modules from land and technology, education and healthcare, geography and transport landed, not yet wired (listed in architecture.md)                                                                                   |
| 2    | civitas-land-tech   | ADR-016 technologies, ADR-015 parcels, leases and the land market                | ADR-025 lands                                         | technologies affect play (requirements, recorded eras, retirement); land leasing affects play (premiums, ground rent, renewal); land premiums by commute; renovation and platting pending                                    |
| 2    | civitas-services    | ADR-033 to ADR-035 education and healthcare                                      | ADR-025 lands                                         | qualifications, staffed schools and clinics, graduates, urgent-care deaths, providers, per-student funding and access by travel time landed; care episodes, claims and tracks pending                                        |
| 2    | civitas-geo         | ADR-036 climate and water sources, ADR-037 soil and deposits                     | ADR-025 lands                                         | weather drives solar, cooling and water; ADR-038 landed: storms and surges flood, damage and close buildings, flood-risk map and overlay; flood history pending                                                              |
| 3    | civitas-transport   | ADR-019 to ADR-023 road graph, travel, transit, freight, utility networks        | ADR-025 lands and land-tech's developer rewrite is in | roads saved as a segment graph, built by design, owned, tolled and transferred; weekly morning peak from each building's street and to the regional highway, traffic overlay and road load; land priced by peak commute time |
| 3    | civitas-land-tech   | ADR-018 condition, maintenance and failures                                      | transport's road segments are in                      | wear, worn output and plant failures landed; maintenance budgets, road failures and backup power pending                                                                                                                     |
| 3    | civitas-geo         | ADR-038 floods and hazards, ADR-039 emissions                                    | ADR-018 is in                                         | pure modules landed, not yet wired: hazards, basins, flood, environment                                                                                                                                                      |
| 3    | civitas-geo         | ADR-040 sanitation and stormwater, on ADR-023's sewer and drain networks         | ADR-023 step 1 is in                                  | pure solve landed, not yet wired: sanitation                                                                                                                                                                                 |
| 3    | civitas-gov         | ADR-029 institutions, ADR-031 fiscal federalism, ADR-032 regions, ADR-017 rules  | ADR-025 lands; regions after transport links          | ADR-031 steps 1–3 landed: public debt, tariffs by policy, tax assignment and coparticipación; ADR-017 rule-based governments landed                                                                                          |
| 3    | civitas-experiments | ADR-026 content packs, ADR-027 developed starts and the scenario editor data     | ADR-025 lands                                         | ADR-026 through step 5 (content packs, saves embed content); ADR-027 step 1 (openings)                                                                                                                                       |
| —    | civitas-docs        | Documents every step as it lands                                                 | continuously                                          |                                                                                                                                                                                                                              |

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
