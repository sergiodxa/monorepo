# ADR-027: Scenarios That Start Developed

## Status

**Accepted** - 2026-12-20

## Background

A `Scenario` today holds territories and governments with their powers and tax rates.
`World.create` generates the terrain from the seed, applies the scenario and founds an empty
city with two starting grants.

Anything more is applied after founding, through player commands:

- `layouts.ts` builds the starter town;
- the experiments' grid city (`app/services/experiments/city.ts`) builds a larger one;
- an experiment's base script runs any command list.

So every game starts empty, and a developed start is paid for from the player's treasury.

The simulation principles ask for more:

- scenarios separate from the engine, which may carry population, demographics, cities and
  infrastructure, budgets and debt, economic conditions, laws, markets and technologies;
- empty, partly developed and fully developed worlds;
- eventually a scenario editor;
- procedural generation reproducible from seeds.

## Context

- **Commands already validate everything**, including the site, slope, water and funds rules
  that civitas-tests is adding. A world built through them is consistent by construction.
- **A save is a complete world.** `Simulation.restore` resumes one exactly, and
  `migrateState` keeps old saves loading.
- **The experiment base already has a scenario's shape** (seed, config overrides, an opening
  script and a warm-up), and its steps cover commands, ready-made layouts and computed commands.
- **Money is conserved.** A pre-built city cannot appear with buildings nobody paid for and
  balances nobody funded, or the ledger stops explaining the treasury.
- **Opening debt waits** for ADR-021's loans.

## Decision

### A scenario is content with a start

A scenario becomes a content kind ([ADR-026](./ADR-026-data-content-packs-without-code.md)) with
these sections:

```ts
interface ScenarioData {
	id: string;
	name: string;
	/** Seeded generation, or a stored terrain for a real place drawn by hand. */
	map:
		| { generator: string; generatorVersion: number; config?: Partial<WorldConfig> }
		| { stored: LayerData /* per layer */ };
	territories: ScenarioTerritory[];
	governments: ScenarioGovernment[];
	/** ADR-016: the calendar's first year and the era table. */
	startYear?: number;
	/** Residents by age band, per territory, before anything is built. */
	population?: Record<string, number[]>;
	/** Opening balances per account, funded from the founding capital (below). */
	balances?: Record<string, number>;
	/** Steps applied at minute 0 in founding mode. */
	opening?: Step[];
	/** Simulated time to run after the opening, before the player takes over. */
	warmup?: Span;
}
```

The `Step` type is the one experiments use today: any command, ready-made layouts, and the
waterside pump. It moves from `app/services/experiments/definition.ts` into the engine as
`opening.ts`, and experiments import it from there. **Computed steps** (functions over the live
world) stay available to TypeScript scenarios in the core pack and to experiments. A JSON pack
uses generators instead (below).

### Founding mode

The opening runs once, at minute 0, after the map and territories exist:

- **Commands validate as usual**, so every site rule applies. A refused opening step fails
  founding with the step and its code, as an experiment's base script does now.
- **Construction is pre-built**: buildings start `operating` with no construction event, since
  their construction happened before the game.
- **Costs are founding capital**: every cost of the opening, and every opening balance, is paid
  from the external market to the payer under the ledger reason `founding`. Money stays
  conserved, the first month's books show what the city started with, and the player's
  treasury starts at its scenario balance rather than at what is left after building.
- **Population is placed directly**: the cohorts are set from `population`, and arrivals are
  booked under the cause `founding`, so the population flow ledger explains them too.
- **Derived state settles before minute 0 ends.** After the opening, the allocate phase of
  [ADR-025](./ADR-025-system-ownership-and-tick-phases.md) runs once without advancing the clock,
  so service, occupancy, employment and `stats` are consistent at the first snapshot. Until
  ADR-022's phases land, founding runs `utilities` and `census` once, which draw no random
  numbers.

### Two sources of a developed start

- **Scripted**, the default: an opening of steps, short and reviewable, rebuilt by today's rules
  every time.
- **Generated**: a generator id with parameters, such as `grid-town` with a block count and a
  zone mix (today's `layoutGridCity`), or later a district or road-network generator. A
  generator is engine code that emits steps from its own `world.random("scenario")` stream, so
  the same seed and parameters give the same opening. Packs name a generator and pass data;
  they never ship one. The scenario records `generatorVersion`, and a generator change that
  alters its output bumps it.
- **Stored state**: a scenario may instead name a stored `WorldState` as its start. This is the
  editor's output and the way to ship a large city that would take long to build:
  - it is migrated by `migrateState`;
  - it is checked by `validateWorld(state)`, which returns a `Result` with the invariant that
    fails: a negative bounded balance, occupancy over capacity, a building on water or a
    dangling id;
  - it carries its own content list under ADR-026.

### Budgets and debt

- **Balances** are opening balances funded as founding capital.
- **Debt** is refused by the scenario schema (`unsupported-field`) until the loans of
  [ADR-021](./ADR-021-fiscal-federalism-transfers-and-public-debt.md) land. A scenario then lists
  opening loans: the principal is disbursed as founding capital and the outstanding balance and
  schedule start as the loan's state.

### Procedural worlds

Map generators gain an id and a version (today's terrain generator becomes version 1), and the
world records both. "Same seed, same world" then holds across app updates: a changed generator is a
new version, and old seeds keep their old map.

### The editor, later

The editor edits `ScenarioData`:

- territories;
- population by band;
- balances;
- an opening built by placing things on the map, recorded as steps;
- **Capture**, which turns the current world into a stored-state scenario.

It comes after the headless pieces below.

### Headless tools first

- `sdxc run scenario validate <file>`: schema, a test founding, and the invariants.
- `sdxc run scenario capture --from <save>`: a stored-state scenario from a save.
- `--scenario <id|file>` on `simulate`, `bench` and `experiment`. An experiment's base becomes
  a scenario reference plus overrides, and the bench's grid city becomes a `grid-town`
  scenario, so benchmarks and experiments start from the scenarios players get.

## Consequences

### Positive

- **Developed starts are consistent and explained**: validated by the same rules, paid for by a
  booked founding capital, and settled before the first frame.
- **One opening format** for scenarios, experiments and benchmarks.
- **Seeds stay reproducible** across generator changes.

### Negative

- **Founding is slower** for large scripted cities. The bench's grid city founds in
  milliseconds, but a metropolis wants a stored state.
- **Stored states age**: each save version migrates them, and a large one is a large file in
  the repo.
- **No opening debt** until ADR-021's loans land.

### Neutral

- **`founding` is a new ledger reason and population cause**, visible in the first month's
  books.

## Implementation Plan

Spec first, each step one commit.

1. **The opening module**: `opening.ts` with `Step` and `applyOpening(sim, steps)` returning
   refusals. Experiments switch to it. A test runs the starter and grid openings and compares
   the result with today's helpers exactly. New engine file plus experiments, results
   unchanged. _Can start once civitas-tests' current engine commit lands, to avoid overlapping
   `layouts.ts`._
2. **`World.create` returns a `Result`**, with scenario error codes (closes the gap row): a
   missing playable territory, player or funder. Small, touches `world.ts`; after integer
   money.
3. **Founding mode**: pre-built construction, the `founding` reason and cause, population and
   balances. Tests check that money and population are conserved from minute 0, that the same
   scenario gives the same snapshot, and that a refused opening fails founding. Touches
   `world.ts`, `commands.ts` and `scenario.ts`; after history.
4. **Settling at founding**: the derived state is consistent at minute 0. A temporary
   utilities and census pass first, then ADR-022's allocate phase.
5. **Generators**: `grid-town@1` from `layoutGridCity`, and map generator ids and versions in the
   world. One save version, after ADR-016's.
6. **Stored-state starts**: `validateWorld`, with a test per invariant, and loading a stored
   start.
7. **Headless tools**: `scenario validate`, `scenario capture`, and `--scenario` on the three
   commands. Experiments and the bench switch to scenarios.
8. **A developed Buenos Aires start**: a core scenario with a grid town, population and balances,
   used by experiments and benchmarks. The New city flow offers the empty map only.
9. **The editor** (civitas-ui), after content packs can be imported.

## Alternatives Considered

### Stored snapshots only

Every developed start is a saved `WorldState`.

- **For**: exact, any shape, and instant to load.
- **Against**: no review of what a start contains, a large file per scenario, and a rule change
  never reaches the shipped city, which may break a rule added later (a pump not on water).

### Scripts paid from the treasury, as now

- **For**: nothing to build.
- **Against**: the treasury's starting figure becomes an accident of construction costs, and
  every opening building starts under construction.

### A declarative initial state applied without commands

Buildings, roads and zones listed as data and written straight into the world.

- **For**: fast, and no command ordering.
- **Against**: a second path that skips the site rules, so a scenario could found a city no
  player could build.

**Recommendation**: scripted and generated openings in founding mode, plus stored-state starts
for the editor and large cities, as decided above.

## References

- [ADR-007](./ADR-007-buenos-aires-default-scenario.md): the default scenario.
- [ADR-025](./ADR-025-system-ownership-and-tick-phases.md): the allocate phase founding settles
  with.
- [ADR-026](./ADR-026-data-content-packs-without-code.md): scenarios as content, and saves'
  content lists.
- `apps/civitas/docs/design/simulation-principles.md`, "Scenarios and World Generation".

## Notes

The user leaves engine structure to the recommendations, and answered the player-facing
questions (2026-12-20):

- a new game starts on the empty map only for now; developed starts serve experiments and
  benchmarks, and come to the New city flow in a later decision;
- when developed starts reach players, they come with the scenario's full budget and the city
  already standing, funded as booked founding capital;
- the scenario editor is a player feature, with scenarios saved and shared as files once content
  packs import.

## As built

- **Step 1** (`simulation/opening.ts`): `Step`, `applyOpening(sim, steps)` and the grid town
  moved into the engine, and experiments and the bench import them from there.
- **Step 2** checks scenarios when content loads. `validateScenario` (in `content/scenario.ts`)
  refuses a scenario with no single playable territory, no single player government, no funder,
  a duplicate id, or a reference to a territory or government it lacks. `loadContent` runs it on
  every merged scenario, so every scenario in a content set can found a city, and
  `World.create` keeps its signature for the trusted content it is given. Founding mode
  (step 3) calls the same check for a scenario file.
