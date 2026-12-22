# ADR-053: Saved World Versions Are Flat Types

## Status

**Accepted** - 2026-12-22

## Background

Every save carries a `version`, and `migrateState` in `world.ts` moves an older save forward
one step at a time. Each older shape had a TypeScript type in `types.ts`, written as the next
newer shape minus what that version added: `WorldStateV33` extended
`Omit<WorldStateV34, "version">`, `WorldStateV32` extended `Omit<WorldStateV33, …>`, and so on
down to version 1. When version 35 added another link, the type-aware lint (`vp lint`)
failed in `world.ts` with TS2589, "Type instantiation is excessively deep and possibly
infinite", and its other errors followed from that one. The coordinator asked for a structure
that the next version cannot break.

## Decision

Each saved version has its own written type, one level from the current `WorldState`:

- `WorldStateVn extends Omit<WorldState, "version" | …>` names every field that differs from
  the current world in that version: fields it lacks, and fields saved in an older shape.
- The type then writes `version: n` and the older shape of each changed field.
- A field shape shared by several versions has a name of its own, written from the current
  type in one step, such as `SavedConfigV6` or `SavedPricesV2`.
- No saved version derives from another saved version.

Each migration step keeps an explicit input and output type,
`migrateVn(state: WorldStateVn): WorldStateVn+1`, and the last step returns `WorldState`.

### Adding a version

When a change takes the save to version N + 1:

1. Add `WorldStateVN` for the outgoing shape: `Omit<WorldState, "version" | changed>`, plus
   `version: N` and the old shape of each changed field.
2. Add the fields the change touched to the `Omit` and the written fields of every older
   version that still has the newer shape of those fields. A version that already writes an
   older shape for one of them keeps it.
3. Retype the step that produced version N so it returns `WorldStateVN` instead of
   `WorldState`.
4. Add `migrateVN(state: WorldStateVN): WorldState`, and add `WorldStateVN` to
   `SavedWorldState`.
5. Run `bunx vp lint apps/civitas` and the migration tests in `world.test.ts`.

## Consequences

- The type checker's work no longer grows with the number of versions, so the deep-instantiation
  error does not return as versions are added.
- An older version's type still follows the current type of every field it has not changed, as
  it did before. A field whose shape changes gets written out in every version that saved it in
  the earlier shape.
- Adding a version touches the older versions' `Omit` lists, a mechanical edit that the type
  checker and the migration tests verify.
