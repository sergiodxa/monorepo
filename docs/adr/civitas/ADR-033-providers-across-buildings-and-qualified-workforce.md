# ADR-033: Providers Across Buildings and Qualified Workforce Pools

## Status

**Accepted** - 2026-12-20

## Background

The education and healthcare specifications both rest on two things the engine does not have:

- **An institution that outlives its buildings.** A hospital "may occupy multiple physically
  separate buildings and modules" and keeps "its identity, history, catchment, licensing, and
  contracts" when it expands (healthcare §7); a school campus is "composed of physical
  buildings and modules, not just one fixed capacity value" (education §9).
- **Workers who differ by what they are qualified to do.** Schools need teachers, hospitals
  need nurses and physicians, businesses demand skills, and schools produce "educated workers,
  not GDP bonuses" (simulation principles). Today every resident of working age is the same
  worker.

[ADR-034](./ADR-034-education-cohorts-providers-and-skills.md) (education) and
[ADR-035](./ADR-035-healthcare-demand-capacity-and-claims.md) (healthcare) build on both. This
record decides them once, so the two systems share one entity and one labour market.

The specifications call a school or hospital an _institution_. The engine calls the entity a
**provider**, because `institutions` already names the political mechanisms (approval,
chambers, elections) that the game-modes proposal gates commands through.

## Context

What the engine has today (`app/services/simulation/`):

- `Building` carries `owner`, `residents` and `workers`; capabilities come from its type, and a
  type's `jobs` is one undifferentiated count.
- `Demographics.cohorts` is seven age bands (`AGE_BANDS`); the labour force is each band times
  its participation rate, and `census` spreads it over every building's positions.
- Schools and clinics are government-placed types with `education: 300` and
  `healthcare: 600`, read only by `census` into `stats`.
- Cohorts have three writers (demographics, migration, demolish); the roadmap's gaps table
  proposes one population owner. civitas-tests is building cause-driven migration and
  diagnostics now.

Constraints from the principles:

- **Stable ids** for entities, providers and policies; a save holds authoritative state
  only.
- **Stocks and flows, nominal and effective capacity** kept apart; population conserved.
- **Cohorts, not individuals**, and no per-tick scans of every building or tile.
- **System boundaries**: a system writes only what it owns.

## Decision

### Providers are entities of their own

```ts
interface Provider {
	id: string; // "prov-<n>", from world.nextId
	kind: "education" | "health"; // more kinds later: research, training, government
	name: string;
	/** The account that collects its revenue and pays its wages, upkeep and rent. */
	account: string;
	/** Who runs it, which decides how it is funded and whether it may fail. */
	operator: "private" | "public" | "nonprofit";
	/** The government that licenses and regulates it, by the powers of its territory. */
	regulator: string;
	/** Buildings that belong to it, in the order they joined. */
	buildings: string[];
	status: "open" | "closing" | "closed";
	/** The minute it was founded, kept through every expansion. */
	founded: number;
}
```

- **Membership lives on the provider only.** A runtime index from building to provider
  is rebuilt on restore, like the occupancy index, so there is one source of truth.
- **Members must reach each other**: every building of a provider lies on one road
  component. Shared modules (a laboratory, a kitchen, a teaching building) serve the whole
  provider, so they can be a bottleneck as well as a saving.
- **Each provider has its own bounded account.** A private one is capitalised from the
  `businesses` investment pool when founded (`provider-investment`) and returns what remains
  when it closes (`provider-liquidation`); a public one is funded by transfers from its
  government. That is what lets a provider "open and close on its finances".
- **Effective capacity is derived, never saved**: the provider's capacity for each service
  is the minimum of what its buildings' rooms, its filled staff positions, its equipment and its
  utility service allow (each building's `efficiency`). The binding constraint is kept as the
  cause of any shortfall.
- **The building keeps its own lifecycle**: construction, upkeep and later its technology
  ([ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md)) and lease
  ([ADR-015](./ADR-015-parcels-leases-and-a-land-market.md)) belong to the building; what it
  contributes to service belongs to its provider. The building's `owner` is the
  provider's account.

Commands (each names its `actor`):

| Command           | Who                                                       | Effect                                                                                           |
| ----------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `found-provider`  | a government with the kind's power, or a private operator | creates the provider, its account and its first building                                         |
| `expand-provider` | the provider's operator                                   | places a module building into it; refused with `not-reachable` off its road component            |
| `detach-building` | the operator                                              | removes a building from the provider without demolishing it                                      |
| `close-provider`  | the operator, or its regulator when it loses its licence  | `closing` for a notice period, then `closed`; its people are re-allocated at the next allocation |

Private operators issue the same commands through the command path, with their account as
actor, rather than calling `startConstruction` directly.

### Qualifications are data, and the population carries them

A new content module, `qualifications.ts`:

```ts
interface Qualification {
	id: string; // "primary", "secondary", "secondary-computing", "teacher", "nurse", "physician"…
	name: string;
	/** Qualifications a holder also satisfies, so an engineer can fill a technician's job. */
	implies: ReadonlyArray<string>;
	/** Months of wage relative to the base wage, so skills reach the economy through pay. */
	wageFactor: number;
}
```

The population gains one dimension, alongside its age cohorts:

```ts
interface Demographics {
	cohorts: number[]; // residents by age band, unchanged
	/** Residents by qualification and age band; each band's sum stays at or below its cohort. */
	qualified: Record<string, number[]>;
}
```

- **The highest qualification only.** Each person counts once, under the most advanced
  qualification they hold; `implies` answers what else they can do. The unqualified are the
  remainder of each band.
- **Every removal keeps the subset.** Deaths, departures and evictions take people from each
  band in proportion to its qualified and unqualified members, through one `demography.ts`
  helper (`removeFromBand`) that every writer uses, so a band's qualified count never exceeds
  its cohort.
- **Ageing carries qualifications along**, by the same per-band share as the cohort.
- **Arrivals bring qualifications**: migration's arrival profile gains a qualification mix per
  band, a scenario field, so a city can attract nurses or engineers it did not train.
- **Awards are requests.** Education and healthcare do not write `qualified`; they issue
  `award-qualification` requests (band, from, to, count), applied by the `population` owner
  of [ADR-025](./ADR-025-system-ownership-and-tick-phases.md) in the tick's allocate phase.
  Until that owner exists, the helper applies them and the ownership table names it.

### One labour market matches positions to qualifications

- **A building type's jobs become a job mix**: `jobs: { general: 40, "secondary-technical": 12 }`,
  keyed by qualification; `general` needs none. Today's types migrate to `general` only, so
  nothing changes until content adds skilled positions.
- **The census fills the most demanding positions first**: each position takes a holder of its
  qualification, or of one that implies it; the overqualified fill lower positions only when
  their own are full. Iteration is in catalog order of qualifications, then building insertion
  order, so it stays deterministic.
- **Wages follow the qualification**: `wage × wageFactor` per filled position, booked under the
  existing `wages` reason.
- **Unfilled skilled positions are a shortfall with a cause** (`no-qualified-workers:<id>`),
  and a building with unfilled positions produces only from the workers it has.
- **Teachers, nurses and physicians are positions like any other**, demanded by providers'
  buildings, so a city's schools and hospitals compete with its businesses for the same people.

### Shared access allocation

Both services allocate demand to capacity by travel and capacity, never a radius:

- **Origins are the mobility model's zones**, which hold the residents of the buildings inside
  them, so the work scales with zones and providers, not with buildings.
- **Travel cost** is the mobility record's saved skim for the `school` and `health` purposes,
  zone to zone, so services see the same congestion as commuters. Before that lands, a
  multi-source search on the road graph from each provider's road tiles gives road distance
  over a configured speed, cached and invalidated when roads change.
- **Allocation is capacity-constrained and deterministic**: each zone's demand goes to reachable
  providers in order of a score (travel time first; price and quality where the service
  uses them), until each provider's capacity fills; what is left is unmet, with the reason:
  `no-reachable-provider`, `full`, `no-staff:<qualification>`, `no-capability`, `closed`.
- One module, `access.ts`, owns this for both services.

### Policies come from the policy catalog

Education and healthcare add no policy store of their own. Every lever is a mechanism key in
the policies-as-data catalog, read with `policyFor(world, territory, key)` and changed with
`enact-policy`, `amend-policy` and `repeal-policy`:

- education: `school-funding`, `school-progression`, `school-exams`, `secondary-tracks`,
  `scholarships`, `school-transport`, `school-staffing`;
- healthcare: `health-provision`, `health-coverage`, `health-coordination`,
  `health-advances`, `health-access`, `health-training`.

Opposing models are different policies for one key (`school-funding/per-student-payment`
against `school-funding/state-schools`), so a branched save differs only in that entry, and
today's behaviour is each key's default.

### What the two systems publish for others

Each service publishes, monthly, in `stats`:

```ts
interface ServiceAccess {
	demand: number; // students or care episodes
	served: number;
	/** Unmet demand by cause, which diagnostics and the page read as is. */
	unmet: Partial<Record<ShortfallCause, number>>;
}
```

- **Migration reads `served / demand`** for education and healthcare as the service-access
  term of its cost of living here (civitas-tests is building that term now). No other system
  turns service levels into a bonus.
- **Diagnostics read `unmet` by cause**, and each provider's binding constraint, through the
  diagnostics format civitas-tests is adding; history keeps the monthly series.

### Settled defaults

The user chose these defaults on 2026-12-20:

- **New Buenos Aires games start with the preferred models**: the scenario enacts
  `school-funding/per-student-payment`, `school-progression/strict`, `school-exams/national-1-100`,
  `secondary-tracks/strategic-funded`, `scholarships/merit-tiers`,
  `health-provision/private-providers`, `health-coverage/universal-public-insurance`,
  `health-coordination/private-primary` and `health-advances/recoverable-advances` at the
  founding. Every alternative stays in the catalog for experiments and for the player to enact.
- **The player governs provision rather than placing it**: policy, contracts and subsidies,
  while private operators choose where to open. The player founds public providers only where
  the enacted provision policy allows public provision.
- **The government holding the power pays**: the one holding `education` or `healthcare` over
  the student's or patient's territory, so in Buenos Aires the player's treasury bears
  per-student payments, public insurance benefits and advances.
- **Skills reach the economy through jobs and wages only**: business types demand qualified
  positions, and wages follow the qualification. A worker's output belongs to the position, not
  to the qualification.
- **Untreated urgent care adds deaths**, and served care over needed care enters migration's
  service access; nothing else reads healthcare.
- **Advances are interest-free** by default, with instalments capped at 10% of disposable
  income and the remainder written off after ten years.

Saves from before these records keep their world: their schools and clinics become public
providers and no policy is enacted, so every key reads its catalog default.

### Save migration

One save version, after integer money, history, parcels and technology:

- every school and clinic becomes a public provider of its owning government, holding that
  one building, with its type's capacity translated into rooms;
- `qualified` is seeded from a scenario `qualificationProfile` by band (Buenos Aires: shares of
  primary, secondary, tertiary and the health and teaching professions), with at least enough
  teachers and nurses to staff the migrated buildings;
- building types' `jobs` numbers become `{ general: n }`.

## Consequences

### Positive

- **One entity, many buildings**: a hospital or campus grows module by module, keeping its
  identity, history and contracts.
- **Skills are a stock with a source**: every qualified worker was trained, imported or seeded,
  and every skilled job filled is a person who exists.
- **Both services share one labour market and one access model**, so their interactions
  (teaching hospitals, biology tracks feeding medical training) need no glue.

### Negative

- **The population state grows** by one array of seven integers per qualification, and every
  cohort writer must use the shared removal helper.
- **The census gets heavier**: matching by qualification is a sort over positions each day.
- **Accounts multiply**, one per provider.

### Neutral

- **Qualifications are content**: a scenario or content pack may add professions without code.

## Implementation Plan

Each step is one `feat(civitas)` commit, test first.

1. **Qualifications catalog and population helpers.** New `qualifications.ts` and tests;
   `demography.ts` gains `removeFromBand`, `ageQualified` and `awardQualification`, with
   property tests that a band's qualified count never exceeds its cohort and that totals are
   conserved. _Pure helpers, no state; can start now._
2. **Provider state and commands.** `types.ts` (`Provider`, `providers` in state),
   `world.ts` (index, `addInstitution`, `migrateState`), `commands.ts`
   (`found-provider`, `expand-provider`, `detach-building`, `close-provider`),
   `changes.ts`; tests for membership, the road-component rule and the migration. _Save version:
   after integer money, history, parcels and technology._
3. **Qualified population in state.** `types.ts` (`qualified`), `systems/demographics.ts`,
   `systems/migration.ts` and `commands.ts` (`demolish`) through the helpers, scenario
   `qualificationProfile`; a long-run test that qualified people are conserved like residents.
   _Collides with civitas-tests' population owner and cause-driven migration: after both._
4. **Job mixes and qualification matching in the census.** `catalog.ts` (job mixes),
   `systems/census.ts`, `systems/economy.ts` (wage factors); a test that a school with no
   teachers in the city fills none of its teacher positions. _After step 3._
5. **Access allocation.** New `access.ts` over zones, a cached road-graph search and allocation;
   tests for determinism, capacity limits and unmet causes. _Can start now; reads
   `RoadNetwork`. Switches to the mobility skims when they land._
6. **Publish service access** for migration and diagnostics. _With civitas-tests' diagnostics._

## Alternatives Considered

### Buildings as the only entity

A multi-building provider as a group label on buildings, with capacity summed per type.

- **For**: no new entity, no new accounts.
- **Against**: nothing holds history, contracts or finances once the first building is
  replaced, and a provider cannot open or close as a business.

### Qualifications as a separate stock, not by age

One count per qualification for the whole city.

- **For**: smallest state.
- **Against**: deaths and departures cannot remove qualified people correctly, retirement
  cannot take an ageing workforce out, and the invariant against cohorts is lost.

### Individuals

An entity per worker or student.

- **For**: exact careers.
- **Against**: the principles ask for cohorts, and a city of millions would not run.

**Recommendation**: providers as entities with their own accounts; qualifications as a
dimension of the age cohorts; one labour market and one access module, as decided above.

## References

- `apps/civitas/docs/design/education-system.md` §3, §9–§10.
- `apps/civitas/docs/design/healthcare-system.md` §7, §9–§10.
- `apps/civitas/docs/design/simulation-principles.md`: system boundaries, state consistency,
  performance.
- [ADR-025](./ADR-025-system-ownership-and-tick-phases.md): the `population` owner and the
  allocate phase awards go through.
- The proposals being written beside this one: policies and laws as data (mechanism keys and
  `policyFor`), game modes and institutional mechanisms (`institutions`), and accessibility
  with trip demand (zones and skims).
- [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md) and
  [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md): the lease and technology
  each building keeps.

## Notes

- **Age resolution for school**: education needs single years of age for grades. ADR-034 adds
  single-year bands from 0 to 24 to `AGE_BANDS`, which this record's per-band arrays follow.
- **Collisions**: steps 3–4 change `demography.ts`, `census.ts`, `migration.ts` and
  `demographics.ts`, all on civitas-tests' queue; step 5 overlaps the mobility record's travel
  times. Save versions go in order: money → history → parcels → technology → providers.
