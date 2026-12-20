# ADR-016: Technologies as Data, Kept by Each Building

## Status

**Accepted** - 2026-12-20

## Background

[ADR-014](./ADR-014-eras-follow-the-calendar.md) settled how technology arrives: a game starts
in the era of its starting year and advances through eras as simulated time passes, with no
research; eras make technologies available or unavailable, and a building type is offered while
the technologies it requires are available. It left the data model open: what a technology is,
how it changes a building, and what a standing building keeps when an era changes.

Today every type in `BUILDING_TYPES` is available from the founding, the calendar has no year,
and nothing records what a building was built with, so a new technology would have nowhere to
live and would change every standing building at once.

## Context

The simulation principles ask for:

- technology availability kept separate from building and infrastructure definitions;
- existing infrastructure that keeps its technology until renovated, replaced or
  decommissioned;
- availability that changes costs, efficiency, capabilities, resource consumption and options;
- content as data with stable ids, and no third-party code in the engine.

The engine reads a building's capabilities from its type in several systems (utilities, census,
development, economy) and in `indicators.ts`, so a technology's effect on a building has to
reach every reader through one path, and has to be expressible as data.

## Decision

### Technologies are catalog data

A new content module, `technology.ts`, holds `TECHNOLOGIES` and `ERAS`, keyed by stable id:

```ts
interface Technology {
	id: string;
	name: string;
	/** Changes to what a building built with this technology can do and costs. */
	effects: ReadonlyArray<TechnologyEffect>;
	/** Share of the new construction cost a renovation to it costs. */
	renovationShare: number;
}

interface TechnologyEffect {
	/** A category, or one type id. */
	target: { category?: BuildingCategory; type?: string };
	/** Multiplies one capability, the construction cost or the monthly upkeep. */
	field: keyof Capabilities | "constructionCost" | "monthlyUpkeep";
	factor: number;
}

interface Era {
	id: string;
	name: string;
	/** Technologies that become available when the era begins. */
	introduces: ReadonlyArray<string>;
	/** Technologies that stop being available for new construction when it begins. */
	retires: ReadonlyArray<string>;
}
```

Two kinds of technology use the same shape:

- **Enabling technologies** are named in a building type's new `requires` list. A type is
  offered only while every technology it requires is available. Effects are optional.
- **Improving technologies** are required by no type. While available, their effects apply to
  every new building their target matches, such as variable-speed drives lowering a pump's
  electricity demand.

Building types stay what they are: footprint, base costs and base capabilities. A different
machine that changes a building's footprint or role is a new type that requires its
technology, not a variant of an old one.

### Eras follow the scenario's calendar

- **A scenario has a start year**: year 1 of the calendar is that year, and the calendar shows
  real years.
- **A scenario has an era table**: `{ era, from: year }[]`, ordered. The available set at any
  minute is the union of every begun era's `introduces`, minus every begun era's `retires`,
  computed in order.
- **Availability is derived, not saved**: it is a function of the scenario's era table and the
  clock, so a save needs no availability state and a restored world computes the same set.
- **An era change is a scheduled event**, `era-begins`, which publishes a `WorldChange` so the
  page can show the new era and its newly offered types.
- **Retiring a technology affects new construction only**: a standing building that uses it
  keeps working until renovated, replaced or demolished.

### Each building keeps its technology

- `Building.technology: string[]` records, sorted, the technologies applied when construction
  started: the type's required technologies plus every available improving technology whose
  target matches.
- **Effective capabilities and costs** are the type's base values multiplied by the recorded
  technologies' factors, computed by one helper, `capabilitiesOf(building)`, cached per type
  and technology set. Every system reads capabilities through it.
- **A new era changes what gets built next, never what already stands.**
- Commands that place a type whose technologies are unavailable are refused with
  `technology-unavailable`, and developers skip such types.

### Renovation, replacement and decommissioning

- **`renovate`** (the owner, or a government with the power its category needs) re-records the
  building's technologies with what is available now. It costs `renovationShare` of the type's
  construction cost under the new technologies, paid by the owner to the external market as
  `renovation`. The building is `renovating` for the type's construction days, with
  efficiency 0, then a `renovation-complete` event restores it. A renovation whose new set
  equals the recorded one is refused with `nothing-to-renovate`; one whose type needs a
  retired technology is refused with `technology-unavailable`.
- **`replace`** demolishes a building and starts a new type on the same footprint in one
  command, at the new type's full construction cost: the path when an era brings a new type.
- **Decommissioning** is `demolish`. A technology may name a decommissioning cost later, when a
  type such as a nuclear unit needs one.
- **Private owners renovate on their own** when the appraisal of
  [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md) shows the savings in upkeep and bills
  over the remaining lease exceed the renovation cost.

### Initial content (proposal)

A small set over the current catalog. Factors and years are illustrative until calibrated with
headless experiments.

| Era       | From | Introduces                                        | Effect                                                                          |
| --------- | ---- | ------------------------------------------------- | ------------------------------------------------------------------------------- |
| `present` | 2015 | `diesel-generation`, enables `generator`          | none                                                                            |
|           |      | `crystalline-pv`, enables `solar`                 | none                                                                            |
|           |      | `fixed-speed-pumping`, enables `waterPump`        | none                                                                            |
|           |      | `variable-speed-drives`, improves water           | water pumps' electricity demand × 0.7                                           |
| `near`    | 2030 | `tracking-bifacial-pv`, improves `solar`          | electricity production × 1.2, construction cost × 1.1                           |
|           |      | `efficient-appliances`, improves residential      | homes' electricity demand × 0.85                                                |
|           |      | `lithium-ion-storage`, enables a `battery` type   | stores energy, once utilities dispatch by time of day                           |
| `late`    | 2045 | `long-duration-storage`, enables a larger storage | a lower cost per kWh stored and a longer discharge; retires `diesel-generation` |

The Buenos Aires scenario would start in 2025, in the `present` era. Storage types wait for the
electricity system to model time of day, since storage shifts energy through time rather than
producing it; until then their technologies arrive with no type that requires them. A
historical scenario would add earlier eras (steam, coal, early electrification) with the same
shape.

### Per-game settings

Chosen at setup and saved with the game; the scenario supplies the defaults.

| Setting             | Options                                                   | Default                      |
| ------------------- | --------------------------------------------------------- | ---------------------------- |
| Start year          | any year the scenario's era table covers                  | 2025 for Buenos Aires        |
| Retiring technology | eras retire old technology from new construction, never   | eras retire it               |
| Private renovation  | owners renovate when it pays, only when the player orders | owners renovate when it pays |

A new game offers the presets "Realistic", "Relaxed" and "Sandbox", each a full set of these
settings, with an advanced panel to change any one of them (the user's answer, 2026-12-20).

### What the player sees

The user chose that public buildings upgrade with the player's approval. When an era makes a
renovation worthwhile, the game lists the public buildings it would pay to upgrade, each with
its cost, downtime and yearly saving, and the player approves them one by one or together. An
automatic policy, off by default, renovates every listed building of a government without
asking. Private owners decide for themselves, as the setting above allows.

### Migration of saves

One save version (after ADR-015's):

- every building's `technology` is its type's required technologies; no improving technology
  applies, so effective capabilities equal today's exactly and the restored world continues
  identically;
- the config gains the default scenario's start year and era table.

`variable-speed-drives` is in the `present` era, so new pumps built after the migration draw
less electricity than the pumps already standing: the coexistence the principles ask for, from
the first save.

## Consequences

### Positive

- **Old and new coexist**: a city ends up with generations of buildings, each with its own
  costs and consumption.
- **Content stays data**: a content pack adds technologies, eras and the types that require
  them without code.
- **No saved availability**: eras are a pure function of the calendar.

### Negative

- **Every capability read changes**: systems read `capabilitiesOf(building)` instead of the
  type, a cross-cutting refactor.
- **Multiplicative effects only**: a technology that changes behaviour rather than quantities
  (storage dispatch) still needs code in the system that owns it.
- **No player control over progress**, as ADR-014 accepts; renovation timing is the player's
  lever.

### Neutral

- **Retirement is explicit** in the era table, so a scenario decides whether old technology can
  still be built after a new era begins.

## Implementation Plan

Each step is one `feat(civitas)` commit, spec first.

1. **Technology catalog, eras and effects.** New `technology.ts` (types, initial content, the
   available set for a year, effect application) and `technology.test.ts`: effects compose,
   retirement removes from the set, every type's `requires` names a known technology.
   `catalog.ts` gains `requires` on the three utility types. _No collision beyond a three-line
   `catalog.ts` change; can start now._
2. **A start year on the calendar.** `calendar.ts` (`yearOf`, formatting with the real year),
   `scenario.ts` (`startYear`), `calendar.test.ts`. _Small; collides with any history work that
   formats dates. After diagnostics and history._
3. **Read capabilities through `capabilitiesOf`.** `indicators.ts`, `systems/utilities.ts`,
   `systems/census.ts`, `systems/development.ts`, `systems/economy.ts`, `commands.ts`; no
   behaviour change, proved by an unchanged long-run snapshot test. _Touches every system:
   schedule after integer money, cause-driven migration and diagnostics, or it conflicts with
   each._
4. **Technology in state.** `types.ts` (`Building.technology`, era table in config),
   `world.ts` (`migrateState` step), `commands.ts` (`technology-unavailable`,
   `startConstruction` records technologies), `systems/development.ts` (skip unavailable
   types), `engine.ts` (`era-begins`), `changes.ts`; tests for the migration's identical
   continuation, the refusal and an era change at its year. _After ADR-015's state step, so the
   two save versions land in order._
5. **Renovate and replace.** `commands.ts`, `engine.ts` (`renovation-complete`), `types.ts`
   (`renovating` status), `indicators.ts` (efficiency 0 while renovating); tests for cost,
   downtime, conservation, and that an era change alone changes no standing building.
   _After step 4._
6. **Private renovation decisions.** In `systems/development.ts`, using ADR-015's appraisal.
   _After ADR-015's developer step._
7. **Documentation and renderer**: rules and world model for civitas-docs; the era in the
   calendar, the renovate tool and each building's technology in the inspector for civitas-ui.

## Alternatives Considered

### Variants inside each building type

A type lists variants (`generator.variants.diesel`, `.gas`), each requiring technologies, and a
building records its variant.

- **For**: one place to read everything a type can be.
- **Against**: technology and building definitions merge again, a cross-cutting improvement
  (efficient appliances) must be copied into every type's variants, and a content pack cannot
  add a technology to a type it does not own.

### One building type per technology, nothing recorded

`dieselGenerator`, `gasTurbine` as separate types gated by era, with no improving
technologies.

- **For**: smallest change: types gain `requires` and nothing else.
- **Against**: efficiency improvements need a new type each, and nothing can renovate a
  building in place.

### A global technology level

One number per country that scales costs and outputs.

- **For**: trivial to implement.
- **Against**: an unexplained multiplier, which the principles forbid, and no coexistence of
  generations.

**Recommendation**: enabling and improving technologies with the recorded set on each
building, as decided above.

## References

- [ADR-014](./ADR-014-eras-follow-the-calendar.md): eras follow the calendar.
- [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md): the appraisal private renovation
  uses.
- `apps/civitas/docs/design/simulation-principles.md`, "Technology and Historical Progression"
  and "Content Extensibility".
- `apps/civitas/docs/design/national-infrastructure.md` §10: generation and storage.

## Notes

The principles also list research, imports, international cooperation and industrial
capability as ways technology may arrive. ADR-014 chose the calendar alone; each of those can
later move a technology's arrival year for one country without changing this data model.

Decided on 2026-12-20, under the user's rule that internal design is settled by
recommendation and gameplay rules in doubt become per-game settings:

- **Technology model**: enabling and improving technologies recorded on each building, as
  recommended.
- **Start year and retirement**: per-game settings, defaulting to 2025 and to eras retiring old
  technology from new construction.
