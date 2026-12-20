# ADR-028: Game Modes Switch Institutional Mechanisms On

## Status

**Accepted** - 2026-12-20

## Background

The simulation principles separate the player's authority from the political and institutional
rules of the simulated country. They ask for configurable elections and terms, public approval,
legislative approval, constitutional reform, government autonomy, public debt authorisation,
administrative efficiency and intergovernmental agreements. Each must stay optional by game
mode, and the playable prototype must need none of them. National-infrastructure.md §2 adds that
the player may run a municipality, a province, a country or, in sandbox, every level at once,
and the user settled that the player can govern the nation outside sandbox mode, under that
mode's institutional rules.

Today the engine has one implicit mode. Every command checks its actor's power, jurisdiction and
funds ([ADR-006](./ADR-006-territories-governments-and-powers.md)) and then applies at once. The
page always acts as `player.government`.

## Context

- **Commands are the single path** for the player, simulated governments and, soon, developers.
  An institutional rule therefore belongs in the command path, as one more check after power,
  jurisdiction and funds.
- **Some rules delay a command, and others refuse it.** A law waits for a vote, and a public
  work waits for staff to process it. Borrowing past a legal limit is refused. Delay needs a
  queue in the saved state. Refusal needs a `RejectionCode`.
- **Sandbox must stay byte-identical** to today's engine while mechanisms are added, so every
  step of this work can land without changing play.
- **Joint authorities already vote**
  ([ADR-013](./ADR-013-joint-authorities-decide-by-majority.md)). A legislature voting on a bill
  is the same act, so one voting body serves both.

## Decision

### A mode is a set of switched-on mechanisms

A game mode is data: which governments the player commands, and which institutional mechanisms
are on, each with its settings. The scenario supplies each mechanism's country-specific
settings, such as Argentina's four-year terms or the Legislatura porteña's sixty seats. The mode
only decides whether each mechanism applies.

| Mechanism                 | What it does when on                                                               | Record                                                              |
| ------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `legislative-approval`    | budgets, laws, tax changes and borrowing become bills a chamber votes on           | [ADR-029](./ADR-029-institutions-as-configurable-mechanisms.md)     |
| `elections`               | chambers and simulated executives serve terms renewed by modelled approval         | ADR-029                                                             |
| `constitutional-reform`   | moving a power between governments needs a supermajority and, if set, ratification | ADR-029                                                             |
| `superior-authorization`  | listed actions of an autonomous government need its superior's consent             | ADR-029                                                             |
| `administrative-capacity` | permits, works and lease transactions wait for staff time                          | ADR-029                                                             |
| `debt-limits`             | borrowing needs authorisation and stays within a debt-service limit                | [ADR-031](./ADR-031-fiscal-federalism-transfers-and-public-debt.md) |

Mechanisms that are tools rather than constraints work in every mode, sandbox included:
policies and laws as data ([ADR-030](./ADR-030-policies-and-laws-as-data.md)), borrowing,
revenue sharing and agreements (ADR-031), public approval as a measured indicator, and the
aggregate neighbours of the multi-city stage
([ADR-032](./ADR-032-aggregate-regions-and-flows-across-borders.md)). In sandbox they apply at
once, with no vote, queue or limit.

The presets:

| Mode         | Player commands                                    | Mechanisms on |
| ------------ | -------------------------------------------------- | ------------- |
| `sandbox`    | every government, and may edit constitutional data | none          |
| `municipal`  | the playable city's government                     | all six       |
| `provincial` | one province's government                          | all six       |
| `national`   | the national government                            | all six       |
| `custom`     | as chosen                                          | as chosen     |

Joint authorities stay governed by ADR-013 in every mode, because their members' majority is
how a shared power works, not an optional constraint. In sandbox the player commands every
member, so their vote always passes.

### State and owner

`WorldState.institutions`:

```ts
interface Institutions {
	mode: "sandbox" | "municipal" | "provincial" | "national" | "custom";
	/** Governments whose commands the player may issue. */
	controlled: string[];
	mechanisms: Partial<Record<MechanismId, MechanismSettings>>;
}
```

The `set-mode` command writes it and nothing else. It is the scenario's setup command at
founding, and afterwards the page's mode switch. Moving into sandbox is allowed at any time.
Moving from sandbox into a constrained mode starts every switched-on mechanism fresh: the next
chamber election falls one full term later, and the chambers seat from the scenario's starting
blocs.
`player.government` stays the government whose view the page shows.

### The command path

`planCommand` gains one check after power, jurisdiction and funds:
`checkInstitutions(world, command)` in a new helper module `institutions.ts`. It returns one of:

- **pass**: apply as today, which is the only outcome in sandbox;
- **refuse** with a new code: `not-controlled` (the page sent a command for a government the
  player does not command), `needs-authorization` or `over-debt-limit`;
- **route** to a queue: the command becomes a `Bill` or an administrative `Case`, and
  `executeCommand` returns a receipt naming it. When the bill passes or the case is processed,
  the stored command is planned again against the world as it then stands, so it is refused if
  funds or the site changed meanwhile, and applied otherwise.

A routed command never mutates the world before it is planned again. The stored command is the
same plain JSON as any command, so a save mid-queue resumes the same way.

`not-controlled` is checked by the host for commands from the page; simulated governments'
commands come from the governance system and carry their own actor.

### Save migration

A new version adds `institutions: { mode: "sandbox", controlled: [player government],
mechanisms: {} }`, which reproduces today's behaviour exactly. The version number is whatever is
next when this lands. History, parcels and technologies queue new versions ahead of it.

### Performance

`checkInstitutions` is a lookup per command in sandbox. Queued bills and cases are few, at most
hundreds, and are processed by their systems at daily or weekly intervals, so the per-tick cost
is unchanged.

## Consequences

### Positive

- **Sandbox is untouched**: with no mechanism on, the engine runs as before, and a test proves
  it byte for byte.
- **One gate**: every institutional rule enters through `checkInstitutions`, so the command
  path for the player, simulated governments and developers stays single.
- **Modes are data**: a new mode, or a country's own variant of one, is a preset of switches.

### Negative

- **Delayed commands need a second planning**: a bill that passes may then be refused, which
  the page must explain.
- **Mode changes mid-game** reset mechanisms, so switching in and out of sandbox can be used to
  reseat a hostile chamber. The page records each switch in the history, so it stays visible.

### Neutral

- **Approval is computed in every mode** as an indicator, even where nothing reads it.

## Implementation Plan

Spec first: each step's tests land red, then the code. Every step keeps sandbox as the default,
so the game stays playable throughout. The order across records:

1. **Mode skeleton** (this record): `types.ts` (`Institutions`), `world.ts` (migration),
   `institutions.ts` (`checkInstitutions` returning pass), `commands.ts` (`set-mode`, the call
   in `planCommand`), and tests including a 20-year sandbox run equal to a run without the
   check. _After metric history, for the save version._
2. **Controlled governments** (this record): the host refuses `not-controlled`, and sandbox
   lets the page act as any government. `host.test.ts`, `commands.test.ts`.
3. **Policies catalog and enactment** in sandbox ([ADR-030](./ADR-030-policies-and-laws-as-data.md)).
4. **Borrowing and debt service** in every mode, then limits as a mechanism
   ([ADR-031](./ADR-031-fiscal-federalism-transfers-and-public-debt.md)).
5. **Tax assignment by kind and revenue sharing** (ADR-031).
6. **Agreements**: transfers and co-funded works (ADR-031).
7. **Public approval** as an indicator, read by nothing yet
   ([ADR-029](./ADR-029-institutions-as-configurable-mechanisms.md)).
8. **Chambers and bills**, also used by joint authorities (ADR-029).
9. **Elections and terms** (ADR-029).
10. **Administrative capacity** (ADR-029), once developers issue construction commands.
11. **Constitutional reform and superior authorisation** (ADR-029).
12. **Aggregate cities and the province's region system**
    ([ADR-032](./ADR-032-aggregate-regions-and-flows-across-borders.md)).
13. **Flows across borders**: commuters, trade, migration and utility links (ADR-032).
14. **Passive funding rules as data, then rule-based governments** (ADR-032, per
    [ADR-017](./ADR-017-simulated-governments-grow-from-passive-to-strategic.md)).
15. **Municipal and national presets** wired to the page's new-game screen; for civitas-ui.

## Alternatives Considered

### A difficulty slider

One number scales every constraint.

- **For**: simple to present.
- **Against**: hides which rule refused a command, mixes unrelated mechanisms, and cannot
  express a country without, say, a debt limit.

### Constraints as player-side rules in the page

The page refuses actions the mode forbids, and the engine stays unconstrained.

- **For**: no engine change.
- **Against**: simulated governments would escape the rules, headless experiments could not
  test them, and the page would infer reasons the engine should give.

### Separate engines or rule sets per mode

- **For**: each mode tuned on its own.
- **Against**: duplicates the command path and breaks policy comparison across modes.

**Recommendation**: switched mechanisms in one command path, as decided above.

## References

- [ADR-006](./ADR-006-territories-governments-and-powers.md): territories, governments, powers.
- [ADR-013](./ADR-013-joint-authorities-decide-by-majority.md): joint authorities vote.
- [ADR-017](./ADR-017-simulated-governments-grow-from-passive-to-strategic.md): simulated
  governments' stages.
- `apps/civitas/docs/design/simulation-principles.md`, "Political and Institutional
  Constraints".
- `apps/civitas/docs/design/national-infrastructure.md` §2.

## Notes

The user answered on 2026-12-20: the player's government never stands for election
([ADR-029](./ADR-029-institutions-as-configurable-mechanisms.md#notes)).

The mode is built as one of the per-game settings (`config.settings.mode`, chosen with a preset
when a game starts), with `sandbox` and `municipal` the modes the Buenos Aires scenario offers so
far. The `institutions` record above arrives with the first institutional mechanism, and a
save from before settings existed plays by the Sandbox preset.
