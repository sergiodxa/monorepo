# Civitas

An original city and country simulation: you govern a territory by building infrastructure,
zoning land and setting policy, and a deterministic engine turns those conditions into homes,
jobs, migration, births and budgets.

Production URL: <https://civitas.games.sergiodxa.com>, published with
`sdxc deploy --skip migrate`.

## Design philosophy

- **Emergent behaviour over bonuses.** No building grants "+10% happiness". A school counts
  students against seats, a clinic counts patients weighted by age, a generator adds kW to the
  road component it touches. City-wide outcomes are sums of those small, physical rules.
- **The player creates conditions; actors respond.** The player zones land, lays roads, places
  public buildings and sets tax rates. Private developers decide what to build, migrants decide
  whether to come, and households pay what they can afford.
- **Everything is accounted.** Money only moves between accounts, people only enter through
  births and migration, and utilities only flow along networks with a capacity.
- **One model for every level.** Territories, governments and their powers describe a world
  from the nation down to a municipality, so the same engine plays a city, a province or a
  country.
- **Deterministic.** The same seed and the same commands produce the same world, tick for tick,
  in a browser, in Bun or in a test.

The default scenario is Argentina, played as the government of the Ciudad Autónoma de Buenos
Aires, an autonomous federal capital with provincial-level powers.

## Start

```sh
bun install
bun dev
```

The dev server listens on http://localhost:3013, run from `apps/civitas`. The Worker reads no
secrets and binds no storage, so `.dev.vars` (copied from `.env.example`) stays empty.

## Everyday commands

From the repository root:

```sh
vp test run "$PWD/apps/civitas/"   # this app's tests, engine included
bun check                          # format, lint and types
```

From `apps/civitas`:

```sh
bun dev                            # the game on http://localhost:3013
sdxc run simulate                  # run the engine headless and print the outcome
sdxc run bench                     # time the engine headless: days/s, ms per tick and per system
sdxc run experiment income-tax     # compare an experiment's variants from one cloned start
sdxc run simulate --scenario buenos-aires  # start from the developed Buenos Aires town
sdxc run scenario validate city.json  # check a scenario file founds a valid world
sdxc run scenario capture --from save.json --pack my-city   # print a pack that starts from a save
sdxc run about                     # the app's name and the versions it runs on
sdxc run typegen                   # the Worker's env types from cloudflare.config.ts
```

The engine runs headless anywhere TypeScript runs, so a test or a script can found a world,
send commands and advance years in milliseconds:

```ts
import { YEAR } from "~/app/services/simulation/calendar";
import { Simulation } from "~/app/services/simulation/engine";

let simulation = Simulation.create({ seed: "test" }, { trackChanges: false });
simulation.execute({
	type: "build-road",
	actor: simulation.player,
	from: { x: 31, y: 48 },
	to: { x: 31, y: 30 },
});
simulation.advanceTo(YEAR);
simulation.snapshot().stats.population;
```

## Cloudflare Services

None. The Worker serves the game's page and its assets; the simulation and the saved game
live in the visitor's browser. Observability is enabled.

## Features

- A generated map shaped like Buenos Aires on the Río de la Plata, in metres above sea level
  (sea, coastal strip, bluff, pampa plateau, a river and forest) from a seed, with a regional
  highway entering from the west.
- Roads, zoning (residential, commercial, industrial, mixed) and public buildings (schools,
  clinics, generators, solar farms, water pumps, parks).
- Private development driven by measured demand, with construction times and developer funds.
- Electricity and water distributed along road components, with local production and capped
  regional imports.
- Cohort demographics in seven age bands, with births, deaths and ageing.
- Weekly migration responding to jobs, housing, service levels and income tax.
- A monthly economy where wages, rent, consumption, taxes, utility bills, imports and upkeep
  are all transfers between accounts.
- A Canvas 2D top-down renderer that mirrors the world from a Web Worker.

## Routes

| Route                             | Methods | Purpose                                                 |
| --------------------------------- | ------- | ------------------------------------------------------- |
| `/`                               | GET     | The game: the page, the renderer and the worker         |
| `/health`                         | GET     | `application/health+json` report for uptime pings       |
| `/wiki`                           | GET     | The wiki of the game, in English; `/wiki/es` in Spanish |
| `/images/buildings/:building.svg` | GET     | A building as the map draws it, for the wiki            |

## Folder map

| Path                                | What lives there                                                         |
| ----------------------------------- | ------------------------------------------------------------------------ |
| `app/services/simulation/`          | The engine: world, commands, engine loop, catalog, scenario, protocol    |
| `app/services/simulation/systems/`  | One file per periodic rule: utilities, census, development, migration, … |
| `app/services/simulation/host.ts`   | Paces a simulation and answers the page's protocol messages              |
| `app/services/simulation/worker.ts` | The Web Worker entry that runs one host                                  |
| `resources/components/game/`        | The renderer: camera math, the page's world mirror, canvas drawing       |
| `app/http/controllers/`             | The game page and the health report                                      |
| `app/initializers/`                 | Router, logger, assets resolver, command line                            |
| `app/commands/`                     | `sdxc run` commands (`about`, `typegen`, `deploy`, `simulate`)           |
| `routes/web.ts`                     | The route contract                                                       |
| `config/`                           | Site name, description and security headers policy                       |
| `docs/`                             | Architecture, simulation rules, world model and roadmap                  |
| `docs/design/`                      | The design specifications the game follows                               |

## Scope

The first vertical slice is one playable municipality on a 128 × 96 map of 10 m tiles, played
entirely client-side. It covers roads, zoning, public buildings, private development, two
utilities, demographics, migration and the monthly economy. Simulated governments exist with
their territories, powers and accounts, and act only as funders today.

The roadmap (`docs/roadmap.md`) grows it toward a world simulation in the stages the design
lays out: utility networks, roads and logistics, several municipalities, regional transport and
markets, national infrastructure with autonomous governments, detailed vehicles, rail, telecoms
and institutions, and aggregate foreign countries.

## Design

The game's design lives in `docs/design/`, the source the engine and the roadmap follow. The
simulation principles govern how every system is built; the four specifications describe what
each system becomes:

- [`simulation-principles.md`](./docs/design/simulation-principles.md) – emergent behaviour
  from mechanisms, policy neutrality, observability, accounting invariants, scenarios,
  performance, saves, headless experiments and accessible gameplay
- [`national-infrastructure.md`](./docs/design/national-infrastructure.md) – national
  development, jurisdictions, motorways, rail, energy, vehicles, water, telecoms, data centres,
  funding models and the staged implementation
- [`healthcare-system.md`](./docs/design/healthcare-system.md) – universal public insurance with
  private providers, insurance coordination, provider levels, composable and teaching hospitals
- [`education-system.md`](./docs/design/education-system.md) – privately operated schools with
  per-student public payments, strategic tracks, national exams and progression
- [`architecture-and-buildings.md`](./docs/design/architecture-and-buildings.md) – architectural
  language, plots and party walls, courtyard houses, unit mixes, institutions and pattern books

## Scripts

| Script                       | Purpose                                 |
| ---------------------------- | --------------------------------------- |
| `bun run dev`                | Start the dev server on port 3013       |
| `bun run build`              | Build the worker, client and Web Worker |
| `bun run start`              | Preview the production build            |
| `bun run cli <command>`      | Run an app command, as `sdxc run` does  |
| `sdxc deploy --skip migrate` | Build and deploy the worker             |

## Deployment

```sh
sdxc deploy --skip migrate
```

It builds, then uploads that build with the app's `deploy` command (`cf deploy --prebuilt`).
The app has no database, so there is no migration step.

## Documentation

- [`AGENTS.md`](./AGENTS.md) – the rules for changing this app
- [`docs/architecture.md`](./docs/architecture.md) – engine, host and renderer; state and the
  worker protocol
- [`docs/simulation-rules.md`](./docs/simulation-rules.md) – every system, its formulas and units
- [`docs/world-model.md`](./docs/world-model.md) – territories, governments, accounts, buildings
  and layers
- [`docs/wiki.md`](./docs/wiki.md) – where the pages of the wiki are and how to write one
- [`docs/roadmap.md`](./docs/roadmap.md) – the staged plan, per system, against the design
- [`docs/design/`](./docs/design/) – the design specifications
- [`docs/decisions.md`](./docs/decisions.md) – what is confirmed, implemented, simplified,
  proposed or open, with the decision records in `docs/adr/civitas/`

## Environment Variables

See `.env.example`.
