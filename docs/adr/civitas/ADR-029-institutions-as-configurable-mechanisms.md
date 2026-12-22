# ADR-029: Institutions as Configurable Mechanisms

## Status

**Accepted** - 2026-12-20

## Background

[ADR-028](./ADR-028-game-modes-switch-institutional-mechanisms-on.md) decides that a game mode
switches institutional mechanisms on, and that each one enters the command path through
`checkInstitutions`. This record designs the mechanisms that shape how governments decide:
public approval, chambers and bills, elections and terms, constitutional reform, autonomy and
administrative capacity. Money between governments (debt, revenue sharing and agreements) is in
[ADR-031](./ADR-031-fiscal-federalism-transfers-and-public-debt.md).

## Context

- **No abstract happiness meter.** The principles forbid unexplained bonuses. Approval must
  come from outcomes the engine already measures: income after rent, tax and bills; work;
  housing; services; and later, commutes and outages.
- **Responsibility follows powers.** A resident who lacks a school seat blames whoever holds
  `education` over their territory, and a blackout falls on whoever holds `infrastructure`.
  Powers are already data ([ADR-006](./ADR-006-territories-governments-and-powers.md)), so
  blame can follow them.
- **Votes already exist.** Joint authorities decide by majority, and a tie goes to the chamber's
  leader ([ADR-013](./ADR-013-joint-authorities-decide-by-majority.md)). A legislature is the
  same body with more seats.
- **Determinism**: every outcome comes from state and named random streams, and every vote and
  election is reproducible and explained.

## Decision

### Public approval

**Owner**: a new `opinion` system, monthly, after `economy`. It reads stats, the ledger,
history and the cohorts. It writes `opinion[governmentId]`.

Approval is the share of residents whose experienced outcomes meet their expectations, computed
per age band and weighted by the band's adults:

1. **Components**, each a measured quantity in its unit: disposable income per household after
   rent, tax and bills; the unemployment rate; rent as a share of income; the shortfall of each
   service (electricity and water service share, school seats per student, clinic capacity per
   weighted demand); and later, commute time and outage hours.
2. **Expectations** are a trailing average of each component, adapting at a configurable rate
   (`EXPECTATION_HALF_LIFE_MONTHS`). People judge change against what they are used to, which
   keeps opposite policies comparable: a city with low taxes and few services is not penalised
   for its choice, only for getting worse.
3. **Satisfaction** for a component is a documented logistic of the gap between outcome and
   expectation, scaled by the component's sensitivity. A scenario sets each band's weights,
   so the young weigh schools and the old weigh clinics.
4. **Attribution**: each component is assigned to the government holding its power over the
   resident's territory. Income after tax is shared between the governments that tax it, in
   proportion to what each takes. A government's approval combines only its own components.

State: `opinion[g] = { approval, components: { [id]: { outcome, expectation, satisfaction } } }`.
Expectations are authoritative. Approval and satisfaction are derived but saved for history and
for votes. Every component reaches the page, so approval always comes with its breakdown.

### Chambers and bills

**Owner**: a new `legislature` system, weekly (a session). It writes `chambers[*].bills`.

A `Chamber` is `{ id, government, seats: { bloc, count }[], chair, quorum, majority }`. A
joint authority's board is a chamber whose seats are its member governments, weighted per
ADR-013. A legislature's seats belong to blocs: the executive's bloc and opposition blocs.

A `Bill` is `{ id, chamber, kind, command, submittedAt, status, votes? }`. Its kind fixes the
majority it needs:

| Kind             | Routed from                                        | Default majority       |
| ---------------- | -------------------------------------------------- | ---------------------- |
| `budget`         | the yearly budget: spending caps per power         | simple                 |
| `tax`            | `set-tax-rate`                                     | simple                 |
| `law`            | `enact-policy` for a policy whose enactment is law | simple                 |
| `borrowing`      | `borrow` (ADR-031)                                 | simple or a scenario's |
| `constitutional` | `reform` (below)                                   | two thirds             |

**Voting rule**, deterministic and explained:

- the executive's bloc votes yes;
- an opposition bloc votes yes when the executive's approval is at or above its
  `supportThreshold`, and on a budget also when rejecting it would leave last year's budget in
  force below current spending commitments;
- the chair breaks a tie.

Each bloc's vote and its reason ("opposition: approval 41% below its threshold 50%") are saved
on the bill and reach the page. A bill that fails returns a diagnostic. The player may amend
and resubmit, but not the same bill in the same session.

**Budget**: in a mode with `legislative-approval`, a government's spending powers draw from
caps that its passed yearly budget sets per power. A command whose cost exceeds the remaining
cap is refused with `over-budget`. Without the mechanism, there are no caps, as today.

### Elections and terms

**Owner**: the `election` scheduled event, handled in `handleEvent`, writes `terms` and the
chambers' seats.

The player's government never stands for election. It holds office for the whole game, so no
vote ends a game or takes control away. Elections renew the chambers it answers to, which keeps
approval consequential: a falling approval returns a chamber where bills pass less often.

`Term = { office, bloc, startsAt, endsAt }`. A scenario sets each chamber's term, its seats,
the share renewed per election (Buenos Aires renews half its legislature every two years) and
the allocation method (`dhondt` by default, as in Argentina).

At each election:

1. **Vote share** of the executive's bloc equals its approval among adult residents, the
   modelled outcome above. A configurable `INCUMBENT_SHARE_FLOOR` is the core vote any bloc
   keeps. Other blocs split the rest by their scenario weights.
2. **Seats** up for renewal are allocated by the method.

Simulated governments' executives face elections once they are strategic
([ADR-017](./ADR-017-simulated-governments-grow-from-passive-to-strategic.md) step 3), with
the same vote share and a change of bloc when another bloc's share is largest. Until then their
terms renew unopposed, which leaves the passive and rule-based stages unchanged.

### Constitutional reform

**Owner**: the `reform` command, through a `constitutional` bill. It writes a government's
`powers` and its constitutional settings.

`reform { actor, change }` moves a power between governments, changes a term or limit, or
changes a government's autonomy. It passes the actor's chamber by its supermajority. If the
scenario says so, it also needs ratification by a majority of the subordinate governments'
chambers, voting by the same rule, or a referendum: approval of the reforming government above
50%. In sandbox, `reform` applies at once, so a player can test a unitary Argentina against a
federal one under the same conditions.

### Autonomy

Autonomy is data on each government: the actions that need another government's consent.

```ts
interface Autonomy {
	/** Actions that need the named government's consent, and which consent rule applies. */
	needsConsent: { action: Command["type"] | BillKind; of: string }[];
	/** Bounds the superior sets on rates this government may levy. */
	taxBounds?: Partial<Record<TaxKind, { min: number; max: number }>>;
}
```

The Ciudad Autónoma de Buenos Aires sets its own taxes within national bounds, and in a
constrained mode it needs national authorisation to borrow abroad. A command needing consent is
routed to the consenting government as a request. Its behaviour decides it: a passive
government grants what its standing rules allow and refuses the rest, a rule-based government
by its rules, and a strategic one by negotiation. Without the `superior-authorization`
mechanism, consent is automatic.

### Administrative capacity

**Owner**: a new `administration` system, daily. It writes `administrations[g].cases`.

Capacity comes from staff: residents employed in government office buildings, a building type
with a `caseHours` capability (hours of processing a month per worker), so capacity costs wages,
needs buildings and draws on the labour market. A technology may raise `caseHours`
([ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md)).

A routed command becomes a `Case { id, kind, command, hoursNeeded, hoursDone, submittedAt }`.
Kinds and their hours are catalog data: a building permit, a public-work start, a lease
transaction, a rezoning. Each day, the system spends the day's hours on cases in submission
order, so a backlog's delay emerges from demand against staff. Each case shows its position and
the expected wait. When it completes, its command is planned again and applied, or refused with
the reason. Without the mechanism, cases complete at once.

### Commands

`reform`, `submit-budget`, `amend-bill`, `withdraw-bill`, `hire-staff` (sets the office
building's staffing target), and the routed forms of existing commands. New rejection codes:
`over-budget`, `needs-authorization`, `bill-pending`.

### Save migration

Each mechanism adds its state in the version that introduces it: `opinion` (expectations start
at the first month's outcomes, so approval starts neutral), `chambers` and `terms` from the
scenario's starting blocs, and `administrations` with empty queues. A save from before the
mechanism existed loads in sandbox ([ADR-028](./ADR-028-game-modes-switch-institutional-mechanisms-on.md)),
so none of this state alters it.

### Performance

`opinion` runs monthly over governments × components × age bands, a few thousand operations.
The legislature votes weekly over a handful of blocs per bill. Administration spends hours daily
over its queue, linear in open cases. Elections are events. None of it touches tiles.

## Consequences

### Positive

- **Explained politics**: every approval figure has its components, every vote its reasons,
  and every delay its queue position.
- **Policy neutral**: approval measures change against expectations, not a preferred policy.
- **Reuses what exists**: joint authorities, powers, buildings, workers and wages.

### Negative

- **Approval is an aggregate** over age bands until households differ by income.
- **Bloc behaviour is a threshold rule**, simpler than real coalitions. Strategic governments
  replace it later.
- **Second planning** of bills and cases can refuse a command the player issued long ago.

### Neutral

- **Expectations adapt**, so a long-stable city has middling approval whatever its level.

## Implementation Plan

Spec first. The global order is in ADR-028. Steps of this record:

1. **Opinion** as an indicator: `systems/opinion.ts`, components from stats and history.
   Tests: approval falls when a clinic closes and recovers as expectations adapt; attribution
   follows `healthcare`'s holder. _After history and cause-driven migration, whose disposable
   income measure it shares._
2. **Chambers and bills**: `institutions.ts` routing, `systems/legislature.ts`, bill and vote
   types, the joint authority's board as a chamber (the first `commuter-rail` command once rail
   exists). Tests: every voting rule, the chair's tie-break, a refused second planning.
3. **Budget caps** per power under `legislative-approval`.
4. **Elections and terms**: the `election` event, D'Hondt allocation and half renewal of
   chambers, with the player's office never up for election. Tests: seat counts against hand-computed D'Hondt tables, determinism across a
   save restored before an election.
5. **Administrative capacity**: the office building type, `caseHours`, `systems/administration.ts`.
   Tests: delays grow with backlog and shrink with staff. _After ADR-015 step 7, when developers
   issue construction commands, so permits have a path._
6. **Constitutional reform and autonomy**: `reform`, ratification, consent requests.
7. **Documentation**: `simulation-rules.md` and `world-model.md`, for civitas-docs. Bill,
   election and queue panels, for civitas-ui.

## Alternatives Considered

### Approval as a satisfaction score with fixed targets

Each component scored against a fixed ideal (unemployment 5%, rent 30% of income).

- **For**: simple, and levels matter.
- **Against**: fixed targets encode a preferred outcome and penalise poor regions whatever their
  trajectory, against policy neutrality.

### Approval per household income group

- **For**: richer, with distributional politics.
- **Against**: needs income distributions the engine does not model yet. It becomes possible
  when households gain incomes, and fits this design by adding a dimension to the bands.

### Probabilistic votes

Each seat votes yes with a probability rising with approval, drawn from a `legislature` stream.

- **For**: less predictable, closer to real defections.
- **Against**: harder to explain, and a player cannot know what support a bill needs.

### Administrative delay as a fixed number of days per kind

- **For**: trivial.
- **Against**: no mechanism. Delay would not respond to staffing, demand or technology.

**Recommendation**: approval against adapting expectations per age band, threshold voting by
blocs, and capacity from staff, as decided above.

## References

- [ADR-006](./ADR-006-territories-governments-and-powers.md),
  [ADR-013](./ADR-013-joint-authorities-decide-by-majority.md),
  [ADR-017](./ADR-017-simulated-governments-grow-from-passive-to-strategic.md),
  [ADR-028](./ADR-028-game-modes-switch-institutional-mechanisms-on.md).
- [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md): technology raising office
  productivity.
- `apps/civitas/docs/design/simulation-principles.md`, "Political and Institutional
  Constraints" and "Policy Neutrality".

## Notes

The user answered on 2026-12-20:

1. **Elections**: the player's government never stands for election; elections renew chambers
   and, once strategic, simulated executives.
2. **Approval**: per age band against adapting expectations, as decided above.
3. **Chamber votes**: opposition blocs support by an approval threshold, and the chair breaks
   ties, as decided above.

Step 1, opinion, was built on 2026-12-22 as a monthly `opinion` system in the respond phase,
after the economy closes the month and before `governance`:

- **Components**, each measured so that more is better: `income` (wages less rent, income tax and
  bills for a resident household), `employment` (employed and commuting workers over the labour
  force), `affordability` (one less rent over wages), `electricity` and `water` (served share),
  `schools` (enrolled over pupils) and `clinics` (treated over demand). A need nothing measures
  counts as met.
- **Satisfaction** is a logistic of the gap to the expectation over a sensitivity: 5% of the
  expected value for income, 3 points of employment, and 5 points of every other share.
  Expectations move halfway to a changed outcome in 12 months.
- **Attribution**: income goes to the governments that collected tax in the city last month, in
  proportion to what each took. Employment and affordability go to the holder of urban planning,
  utilities to the holder of infrastructure, schools to education, and clinics to healthcare.
- **Approval** weighs each adult band by its people, with band weights in `BAND_WEIGHTS`:
  the young weigh schools and the old weigh clinics. The weights are constants for now, and a
  scenario field later.
- **State**: `opinion.expectations` holds the city's expectation for each component, and
  `opinion.governments` holds each government's last approval with its components. Each
  approval reaches the page as an `opinion` change.
- **Streets**, added later behind the `streetsOpinion` setting (`judged` in every new game,
  `ignored` in saves from version 42 and earlier). Each government answers for the streets it
  owns (`segment.owner`), whose repaving its own maintenance budget pays, judged on its own
  streets whatever its part of the city's driving. Unlike the other components, the streets
  are judged against a fixed standard, streets in good repair, because an adapting expectation
  let residents get used to a decade of potholes. In detail:
  - **Badness:** each segment counts by its vehicle-km. A smooth one counts 0; a potholed one
    0.2 when its potholes are new, growing to 0.8 as they deepen towards breaking it up; a
    broken or closed one 1. So each further cut in maintenance costs more approval.
  - **Memory:** residents remember the streets as they lived them lately, moving halfway to the
    streets as they are now every 3 months (`opinion.streets[owner]`). A fault builds up over
    months, and repairs win approval back over a few.
  - **Satisfaction:** one half while bad driving stays within 5%, then down to none along
    straight lines between points: little with a few bad streets (a 25th of the way at 12%), a
    third with every street lightly potholed, most of it once potholes run deep, and all of it
    with every street broken.
  - **Share:** the streets take a share of the owner's approval by city size: 0.16 up to 2,000
    residents, 0.14 more per tenfold growth, capped at 0.4 from about 100,000. A government
    whose own streets are all broken loses about 7 points in a town, 14 in a city of 20,000
    and 18 in a large city; deep potholes everywhere cost a large city about 16. Each age band
    scales the share by its weight for streets.
  - **Car repairs** stay out: households already pay them from their income.

Step 2, chambers and bills, was built on 2026-12-22, behind the `legislature` setting. Realistic
plays with `bills`; relaxed and sandbox play by `decree`. Saves from before it keep `decree`.

- **Routing**: `Simulation.submit` is the player's entry, and the host calls it for page
  commands. Tests, experiments and simulated governments keep `execute`, which applies at once.
  Three kinds of command become bills when the actor has a chamber:
  - `set-tax-rate` becomes `tax`;
  - `borrow` becomes `borrowing`;
  - enacting or repealing a policy becomes `law` or `constitutional`, by the catalog's `enactment`.

  A decree policy and every other command apply at once.

- **Submitting**: a bill is created only when its command would be accepted that day. An
  identical pending bill refuses it with `bill-pending`.
- **Sessions**: the weekly `legislature` system votes every pending bill once, using the
  executive's last approval (one half before the first month). A passed bill applies its command
  through `executeCommand`. If the world no longer allows it, the bill lapses with that refusal.
  Decided bills stay on record for a year.
- **Majorities**: simple is more than half of the seats; constitutional is two thirds. On an even
  split, the chair's bloc decides.
- **Buenos Aires**: the city's 60-seat legislature has three blocs:
  - `governing`, 24 seats, which holds the chair;
  - `moderate-opposition`, 20 seats, supporting from 50% approval;
  - `hard-opposition`, 16 seats, supporting from 65% approval.

  A new game's bills pass. They start failing once approval drops below one half.

**Fiscal emergencies.** Approval recovers slowly after a sharp cut. With a 12-month half-life,
a city whose clinics lose half their capacity stays near 28% approval and is only back to 39%
after three years. Without another rule, a city short of money would see its tax and loan bills
fail for years. A bloc marked `emergencySupport` therefore backs `tax` and `borrowing` bills at
any approval while its government is in a fiscal emergency. In Buenos Aires that is the moderate
opposition, which gives such a bill 44 of 60 seats. An emergency is a bounded treasury holding
less than three months of running spending (financing and paying for assets left out), unless a
year of its running surplus would rebuild them; once in one, it takes four months to leave. Laws still follow approval. A city in trouble can always
raise taxes or borrow. It can also cut spending by decree, ask the province or nation for a
transfer agreement, and wait for expectations to adapt.

Each bill carries `votesAt`, the session that votes it or voted it. A failed or lapsed bill
carries `nextVoteAt`: it may be sent again at once and is voted at that session. Version 32
fills both on saved bills and gives a Buenos Aires chamber its emergency support.

Step 4, elections, was built on 2026-12-22 in `elections.ts`. The weekly `legislature` system now
owns `chambers` too. It holds any due election before the session votes, so bills meet the new
seats.

- **Calendar**: a scenario chamber's `elections` gives the month, the years between elections, a
  year in step with them, the seat classes in renewal order, and the opposition's vote weights.
  At founding, the first election is the next date after the start. Buenos Aires elects in
  October of odd years and renews one 30-seat class each time, for 4-year terms. A game
  starting in 2025 votes in its tenth month.
- **Shares**: the executive's bloc takes its approval. `CORE_VOTE_SHARE` (10%) is the floor every
  bloc keeps, and the executive's share is clamped to leave the others theirs. The opposition
  splits what is left above their core votes by their weights: 60/40 for Buenos Aires's
  moderate and hard opposition. At 50% approval, the governing bloc wins 15 of 30 seats (27 in
  all). At 20%, it wins 6 (18 in all).
- **Seats**: D'Hondt. A tie goes to the larger share, then to the bloc listed first.
- **The player sees**: `elections.nextAt`; `elections.projection`, the next election at this
  week's approval, with each bloc's share, seats won and lost, and new total; and
  `elections.last`, the same for the election held, which explains why seats changed. Each week
  sends a `chamber` change.
- The player's office is never up for election.
- Save version 33 gives a Buenos Aires chamber its calendar from the save's own date.
