# ADR-026: Data Content Packs Without Code

## Status

**Proposed** - 2026-12-20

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

### Saves record their content

- `WorldState.content` lists `{ id, version, hash }` for every loaded pack, in load order. The
  hash is SHA-256 of the pack's canonical JSON (keys sorted), taken from
  `crypto.subtle.digest` in the host, never inside a system.
- **On restore**, the host loads the listed packs and compares hashes:
  - a missing pack refuses the restore with `missing-content-pack`;
  - a pack whose hash differs refuses with `content-changed`.

  Both reasons are shown to the player. The player may choose **Continue with current
  content**, which restores and records the switch in `WorldState.contentChanges` (minute, old
  and new hashes). A game's rules never change without a record.

- The core pack's version moves with the app, and a core change that alters results bumps it.
  Existing saves then ask, as above. **A save migration that only renames or restructures
  content is not a content change**, and keeps the old hash under an alias.

### Where packs come from

- **Browser**: the page imports a `.json` file, validates it in the worker, and keeps it in
  local storage beside the saves.
- **Headless**: `sdxc run simulate|bench|experiment --content <file>` (repeatable). An
  experiment's base names its packs, so a definition is reproducible with its content.

## Consequences

### Positive

- **Content is versioned with each game**: a balance change never silently alters a save.
- **New buildings, technologies, policies and scenarios** need no engine code, and no code runs
  from a pack.
- **Experiments can compare content**: two variants differing by a pack is a content A/B test.

### Negative

- **Every system's catalog read changes** to `world.content`, a refactor that overlaps
  ADR-016's.
- **Behaviour stays bounded by engine mechanics**: a pack cannot invent a capability. That is
  intended, but it means modding depth grows only as the engine does.
- **A restore can be refused** when content is missing, which needs clear page copy.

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
5. **Saves record content**: `WorldState.content` and the restore check with its two codes. One
   save version after ADR-016's.
6. **Headless `--content`** on `simulate`, `bench` and `experiment`, and `content` in an
   experiment's base.
7. **Browser import** (civitas-ui): import, validate, list and remove packs, and the restore
   prompt.
8. **Policies as content**: ADR-020's policy catalog becomes a content kind, each lever as its
   mechanic lands.

## Alternatives Considered

### TypeScript packs

A pack is a module exporting typed data, loaded with `import()`.

- **For**: type checking for authors and no schema to maintain.
- **Against**: importing a module runs its code. That is exactly the third-party execution the
  principles rule out.

### Embed the resolved content in every save

- **For**: a save is self-contained and always restores exactly, even with a pack gone.
- **Against**: a balance fix never reaches an old game, and each save carries the whole catalog.
  It remains a possible option for exported saves meant to be shared.

### Last-loaded wins for overrides

- **For**: the simplest loader.
- **Against**: the result depends on import order, which the player cannot see, so two players
  with the same packs could run different rules.

**Recommendation**: JSON packs, a recorded content list with hashes, and explicit overrides of
required packs, as decided above.

## References

- [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md): technologies and eras,
  the first new kinds.
- [ADR-025](./ADR-025-system-ownership-and-tick-phases.md): the context through which systems
  read content.
- [ADR-027](./ADR-027-scenarios-that-start-developed.md): scenarios as a content kind.
- `apps/civitas/docs/design/simulation-principles.md`, "Content Extensibility".

## Notes

The user leaves engine structure to the recommendations (2026-12-20): saves record their packs
by version and hash, and a pack overrides only the packs it requires, with conflicts refused.

One player-facing question remains before this record is accepted:

1. **When the rules a save was played with change** (a game update or a changed pack), does the
   player choose on loading between continuing with the new rules and keeping the old version
   (recommended), does the save move to the new rules quietly, or does every save keep its
   original rules for good? The last means a balance fix never reaches an existing game.
