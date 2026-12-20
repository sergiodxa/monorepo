# ADR-026: Data Content Packs Without Code

## Status

**Accepted** - 2026-12-20

## Background

Content is compiled into the engine today:

- building types are `BUILDING_TYPES` in `catalog.ts`;
- the one scenario is `ARGENTINA` in `scenario.ts`;
- [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md) adds `TECHNOLOGIES` and
  `ERAS` the same way.

Systems import these modules directly. A save does not say which content it was played with,
so changing a building type's capabilities silently changes every existing game.

The simulation principles ask for data-driven content with stable ids and versioned schemas,
and eventually user-created packs, with no third-party code execution.

## Context

- **Content kinds** in the principles: buildings, vehicles, infrastructure, resources,
  industries, technologies, architectural patterns, government policies and scenarios. The
  engine has mechanics for buildings and scenarios today. Technologies and eras are proposed
  (ADR-016), and policies exist only as tax rates.
- **Capabilities are already physical quantities** (kW, m³ a day, residents, jobs), read
  generically by systems, so a new building type needs no code.
- **Determinism**: the same seed, commands and content give the same world. Content is part of
  the rules.
- **Persistence is local** ([ADR-001](./ADR-001-engine-as-a-portable-typescript-service.md)):
  packs would be imported files kept in the browser, not downloads from a server.

## Decision

### A pack is a JSON document

```ts
interface ContentPack {
	/** Lowercase, `a-z0-9-`; unique and never reused. */
	id: string;
	/** Semver; content changes that alter results bump at least the minor version. */
	version: string;
	/** The pack format; the loader migrates older formats forward, as saves are. */
	format: 1;
	name: string;
	requires?: Array<{ id: string; version: string /* semver range */ }>;
	buildings?: Record<string, BuildingTypeData>;
	technologies?: Record<string, Technology>;
	eras?: Record<string, Era>;
	policies?: Record<string, PolicyData>;
	scenarios?: Record<string, ScenarioData>;
	/** Field-level changes to entries another, required pack defines. */
	overrides?: Partial<Record<ContentKind, Record<string, unknown>>>;
	/** Labels and colours the page may use; the engine ignores this section. */
	presentation?: Record<string, { label?: string; color?: string }>;
}
```

- **The built-in content is the `core` pack.** `catalog.ts`, `scenario.ts` and ADR-016's
  `technology.ts` stay TypeScript modules for type checking, and assemble one `ContentPack`
  object that a test validates against the same schema as any imported pack.
- **Packs are data only.** A pack is JSON parsed with `JSON.parse` and checked with a
  `remix/data-schema` schema through `@sdxc/validate`. The loader never evaluates code,
  formulas or expressions.
  - A building's behaviour comes from capabilities the engine defines (an enum in the schema).
  - A technology's effect comes from the fields ADR-016 lists.
  - A policy comes from levers the engine exposes, as catalogued by
    [ADR-020](./ADR-020-policies-and-laws-as-data.md).
  - Anything else is refused with the path and the allowed values.
- **A kind ships with the mechanic that reads it.** The format reserves `resources`,
  `industries`, `patterns` and `vehicles`. A pack that sets one before the engine reads it is
  refused with `unsupported-kind`, so no pack depends on a schema invented ahead of its rules.
  Each kind's schema is written with the record that introduces its mechanic:
  - industries are recipes in resource units per worker;
  - architectural patterns are typology parameters (floors, coverage, dwelling area) from which
    building types derive.

### Stable ids

- Core ids stay bare (`house`, `generator`), since saves already hold them.
- Every other pack's ids are prefixed with its own id and a slash (`rioplatense/conventillo`),
  checked at load, so two packs can never collide.
- **An id is never reused or renamed.** A pack that renames an entry lists the old id in the new
  entry's `aliases`, and the restore of a save maps an alias to its entry.

### Loading order and overrides

- **The order is deterministic**: `core` first, then the other packs topologically by
  `requires`, with ties broken by id in ascending code-point order. The order of files on disk
  or in the browser never matters.
- **A pack adds entries** under its own prefix freely.
- **A pack changes another pack's entries** only through `overrides`, and only for a pack it
  `requires`. Overrides merge field by field, and `capabilities` merge key by key. Setting a
  field to `null` removes an optional field.
- **Two packs overriding the same field** are refused with `override-conflict`, unless one
  requires the other, in which case the dependant wins. The result never depends on which pack
  was imported last.
- The loader returns a `Result<ContentSet, ContentError>`. A `ContentSet` is the frozen, merged
  content the world reads (`world.content.buildings[type]`), and replaces the module imports in
  every system. This lands together with ADR-016's `capabilitiesOf`, which reads through it.

### Saves keep the rules they started with

A save plays by the content and engine it started with, for good; updates reach new games only.
Rules come from two places, and each is pinned its own way.

- **Content is embedded**: `WorldState.content` holds the resolved `ContentSet` the game was
  founded with, plus `{ id, version, hash }` for every pack in load order. The hash is SHA-256
  of the pack's canonical JSON (keys sorted), taken from `crypto.subtle.digest` in the host,
  never inside a system. On restore the world reads the embedded set, so a pack that is changed,
  removed or never installed on this device does not affect the game. Browser storage keeps
  each distinct set once, keyed by its hash, and saves refer to it, so many saves of one game
  cost one copy.
- **The engine is versioned and kept**: each release that can change results gets an engine
  version, and its worker bundle is published at an immutable, versioned path that stays
  served. A save records its engine version, and the page starts that version's worker to run
  it. The current engine runs new games only, so a mechanic changes in place with no old code
  path kept beside it.
- **The page speaks every engine's protocol**: the worker protocol carries a version, and the
  page keeps an adapter for each protocol version still in use by a served engine, while a new
  feature appears only for engines that report it. A save never migrates to a newer engine.
- **The player sees** the version a game runs on, in its save details and its settings, and a
  note that newer rules apply to new games. No prompt appears when loading.
- **Save migrations stay within a version**: a migration only restructures a save for the
  engine it already names, and never changes its rules.
- **Exported saves** carry their content set and engine version, so a shared save runs anywhere
  that still serves that engine.

### Where packs come from

- **Browser**: the page imports a `.json` file, validates it in the worker, and keeps it in
  local storage beside the saves.
- **Headless**: `sdxc run simulate|bench|experiment --content <file>` (repeatable). An
  experiment's base names its packs, so a definition is reproducible with its content.

## Consequences

### Positive

- **A game's rules never change**: content and engine are pinned when it starts, so a save
  always plays as it did, on any device.
- **New buildings, technologies, policies and scenarios** need no engine code, and no code runs
  from a pack.
- **Experiments can compare content**: two variants differing by a pack is a content A/B test.

### Negative

- **Every system's catalog read changes** to `world.content`, a refactor that overlaps
  ADR-016's.
- **Behaviour stays bounded by engine mechanics**: a pack cannot invent a capability. That is
  intended, but it means modding depth grows only as the engine does.
- **A fix never reaches an old game**: a balance or bug fix applies to new games only.
- **Every engine stays served** with an adapter in the page for its protocol, and storage grows
  with each distinct content set.

### Neutral

- **Presentation is advisory**: the renderer keeps its own sprites and may use a pack's labels
  and colours for ids it does not know.

## Implementation Plan

Each step is one commit, spec first.

1. **Schemas for today's kinds**: `content/schema.ts` (buildings, scenarios, the pack envelope),
   with a test that validates `BUILDING_TYPES` and `ARGENTINA` and refuses an unknown
   capability, a bad id and an unsupported kind. New files. _Can start now._
2. **The core pack**: `content/core.ts` assembles the core pack. A test checks its ids are bare
   and stable, using a checked-in list of every core id, so removing one fails. New files.
   _Can start now._
3. **The loader**: `content/load.ts` with ordering, prefixes, overrides, conflicts and aliases,
   and error codes. Pure functions, with tests for each rule and for an order independent of
   input order. New files. _Can start now._
4. **The world reads `world.content`**: systems, `indicators.ts` and `commands.ts` stop
   importing the catalog. Results unchanged. _Touches every system: land with ADR-016 step 3,
   after civitas-tests' diagnostics, and before ADR-025 step 7._
5. **Saves embed content**: `WorldState.content` with the resolved set and pack list, the
   hash-keyed store in the browser, and a test that a save restores identically after its pack
   changes or is removed. One save version after ADR-016's.
6. **Engine versions**: an engine version recorded in saves, the worker built to a versioned,
   immutable asset path, a versioned worker protocol, and a test that a save names the engine
   that wrote it. Before the first release a player could keep saves from.
7. **Headless `--content`** on `simulate`, `bench` and `experiment`, and `content` in an
   experiment's base.
8. **Browser import** (civitas-ui): import, validate, list and remove packs, and each save's
   engine version in its details.
9. **Policies as content**: ADR-020's policy catalog becomes a content kind, each lever as its
   mechanic lands.

## Alternatives Considered

### TypeScript packs

A pack is a module exporting typed data, loaded with `import()`.

- **For**: type checking for authors and no schema to maintain.
- **Against**: importing a module runs its code. That is exactly the third-party execution the
  principles rule out.

### Ask on loading when rules changed

The save records hashes, and a mismatch asks the player whether to continue with the current
content or stop.

- **For**: fixes reach old games, and saves stay small.
- **Against**: a game's rules change under it. The user chose saves that keep their rules for
  good.

### Keep old rules as switches in one engine

One engine runs every version, with each changed mechanic kept behind a rules version.

- **For**: one worker bundle, and no old builds to serve.
- **Against**: every system carries every past variant of its mechanics, forever, and a missed
  switch silently changes old games.

### Last-loaded wins for overrides

- **For**: the simplest loader.
- **Against**: the result depends on import order, which the player cannot see, so two players
  with the same packs could run different rules.

**Recommendation**: JSON packs, content embedded in each save, archived engine versions, and
explicit overrides of required packs, as decided above.

## References

- [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md): technologies and eras,
  the first new kinds.
- [ADR-025](./ADR-025-system-ownership-and-tick-phases.md): the context through which systems
  read content.
- [ADR-027](./ADR-027-scenarios-that-start-developed.md): scenarios as a content kind.
- `apps/civitas/docs/design/simulation-principles.md`, "Content Extensibility".

## Notes

The user leaves engine structure to the recommendations, and answered the player-facing
question (2026-12-20): a save keeps the rules and content it started with for good, and updates
reach new games only. That answer moved this record from recorded hashes and a prompt on loading
to embedded content and archived engine versions.
