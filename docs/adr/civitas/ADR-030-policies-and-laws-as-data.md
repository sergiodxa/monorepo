# ADR-030: Policies and Laws as Data

## Status

**Accepted** - 2026-12-20

## Background

The design specifications describe many policies: per-student school payments and merit
scholarships, universal public insurance with private insurance as the primary payer,
progressive vehicle inspection, lease terms set by the nation
([ADR-015](./ADR-015-parcels-leases-and-a-land-market.md)), tolls and concessions. Policy
neutrality asks that opposing policies can be tested under the same conditions, and content
extensibility asks that policies be catalog entries with ids that never change.

Today the only policy is a tax rate, set by `set-tax-rate`. Tariffs and other prices sit in
`WorldConfig.prices` with no owner.

## Context

- **Effects come from mechanisms.** A policy may change only what a system already reads: a
  price, a rate, a schedule, an eligibility rule. It cannot add "+5% approval".
- **Who decides depends on powers.** A policy over schools needs `education`, and a policy over
  lease terms needs the land power the scenario gives the nation.
- **Enactment differs by country and mode.** A decree applies at once. A law passes a chamber
  when `legislative-approval` is on
  ([ADR-029](./ADR-029-institutions-as-configurable-mechanisms.md)). A constitutional rule needs
  reform.
- **Experiments branch on policy.** The headless experiment runner already compares variants by
  patching config. Policies give it a named, saved lever.

## Decision

### The catalog

`POLICIES` in a new `policies.ts`: one entry per policy, keyed by a stable id.

```ts
interface PolicyDefinition {
	id: string;
	name: string;
	/** The power whose holder enacts it, and whose territory it covers. */
	power: Power;
	enactment: "decree" | "law" | "constitutional";
	/** The mechanism it configures; at most one enacted policy per mechanism and territory. */
	mechanism: MechanismKey;
	parameters: Record<string, ParameterDefinition>;
}

interface ParameterDefinition {
	unit: string;
	default: number;
	min: number;
	max: number;
	/** The system that reads it, checked by a test. */
	readBy: SystemName;
}
```

A **mechanism key** names a decision a system makes, such as `school-funding`, `lease-terms`,
`utility-tariffs`, `vehicle-inspection` or `rent-regulation`. Opposing policies are different
entries for the same key: `school-funding/per-student-payment` against
`school-funding/state-schools`, or `rent-regulation/none` against `rent-regulation/indexed-cap`.
Because one key holds one policy, switching between them is a single command, and a branch of a
save differs only in that entry.

A policy entry has no field for an outcome. A parameter is read by the system named in
`readBy`, and a catalog test asserts every parameter is read by that system and nothing else.
Retired policies stay in the catalog, marked `retired`, so saves that reference them load.

### State and owner

`Government.policies: Record<MechanismKey, { policy, parameters, enactedAt }>`, written only by
the policy commands. A system reads the policy that applies to a territory through
`policyFor(world, territory, key)`, a helper in `policies.ts`. It returns the entry of the
innermost government holding the policy's power over that territory, or the catalog default
when none has enacted one. Today's behaviour becomes the default policy for each key. For
example, `utility-tariffs/flat` carries the current `prices.electricity` and `prices.water`.

### Commands

- `enact-policy { actor, policy, parameters }` replaces whatever the actor has for that key.
- `amend-policy { actor, key, parameters }`.
- `repeal-policy { actor, key }` returns the key to the default.

Each checks the power and the parameter ranges (`invalid-parameter`, `unknown-policy`). It then
passes through `checkInstitutions`. A decree applies. A law becomes a `law` bill under
`legislative-approval`. A constitutional policy goes through `reform`. A policy may name a
`phaseIn` in days, scheduled as an event, because an announcement does not change the world at
once (national-infrastructure.md §17).

### Policy neutrality in tests

- **Every catalog policy runs**: a test enacts each policy at its defaults and at its bounds
  on the same seed and runs a year, asserting money and population conservation.
- **Opposing policies are comparable**: for each mechanism key with two or more policies, the
  experiment runner's example suite holds a variant per policy on the same seed and layout,
  reporting the same metrics.
- **No outcome levers**: the catalog test above.

### First policies

1. `utility-tariffs/flat` (default, today's prices) and `utility-tariffs/block`, a higher price
   above a monthly allowance, read by `economy`.
2. `lease-terms/fixed-by-use`, for [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md)'s
   nation-set terms, read by the lease commands and the expiry event.
3. `school-funding` and `health-coverage` entries, when the education and healthcare models land
   (civitas-services' records).

### Save migration

The version that introduces the catalog adds `policies: {}` to every government, so every key
reads its default, which reproduces today's prices. `prices.electricity` and `prices.water` move
into the default policy's parameters. The migration copies a save's configured values into an
enacted `utility-tariffs/flat` for the player's government whenever they differ from the
default.

### Performance

`policyFor` walks a territory's ancestors, at most four levels. Systems that read a policy per
building cache it once per run, per territory.

## Consequences

### Positive

- **Branchable**: a policy experiment is one command on a copy of the save.
- **Extensible**: a content pack adds a policy as data, with its ids kept stable.
- **Auditable**: a test proves no policy reaches an indicator except through a system.

### Negative

- **A system must be taught each mechanism key**, so a new kind of policy is engine work, while
  a new policy over an existing key is only data.
- **Config prices move**, which touches `economy` and the save.

## Implementation Plan

Spec first. The global order is in
[ADR-028](./ADR-028-game-modes-switch-institutional-mechanisms-on.md). Steps of this record:

1. **Catalog and helper**: `policies.ts`, `policies.test.ts` (ranges, retired ids, `readBy`
   coverage), with no state yet. _No collision; can start now._
2. **Enactment in sandbox**: `types.ts`, `world.ts` (migration), `commands.ts`
   (`enact-policy`, `amend-policy`, `repeal-policy`), `utility-tariffs` read by
   `systems/economy.ts`. _After the mode skeleton; prices are already integer centavos._
3. **Experiment variants**: a `policy` patch kind in the experiment definitions, replacing the
   config patch for policy levers.
4. **Routing laws** to bills, once chambers exist.
5. **Lease terms**, with ADR-015 step 5.

## Alternatives Considered

### Policies as scripts

Each policy a function over the world.

- **For**: any effect expressible.
- **Against**: third-party code in the engine, outcomes that bypass mechanisms, and nothing a
  test can audit.

### Policies as modifiers on indicators

Each policy multiplies named indicators.

- **For**: trivial to add.
- **Against**: exactly the unexplained bonus the principles forbid.

### Keep levers in `WorldConfig`

- **For**: already there.
- **Against**: no owner, no power, no enactment, and a different shape for every lever.

**Recommendation**: catalog policies over mechanism keys, as decided above.

## References

- [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md): lease terms.
- [ADR-028](./ADR-028-game-modes-switch-institutional-mechanisms-on.md),
  [ADR-029](./ADR-029-institutions-as-configurable-mechanisms.md).
- `apps/civitas/docs/design/simulation-principles.md`, "Policy Neutrality" and "Content
  Extensibility".

## Notes

Accepted on 2026-12-20 under the user's rule that engine structure follows the records'
recommendations. The record raises no product or player-experience question.

Built on 2026-12-20 with these implementation choices:

- **One command enacts and amends**: `enact-policy` replaces whatever the actor holds for the
  mechanism, so enacting the same policy with new parameters amends it; `repeal-policy` takes it
  out of force.
- **Inheritance**: `policyFor` walks from the territory up its ancestors, and the first
  government there that holds the power and has enacted a policy wins. A local policy therefore
  overrides a national one, and with none in force the scenario's own rule applies.
- **The first mechanism is `utility-tariffs`**, with `flat` and `cross-subsidy` (households pay a
  share of the tariff, businesses a multiple). Its defaults equal the scenario's prices.
  `utilityTariff` prices a unit for any account. The economy bills through it once the tick
  phases of ADR-025 land in `economy.ts`.
- **Coverage is behavioural**: each policy has a test that shows its parameters changing what
  its reader computes, in place of a source scan for the parameter's name.
