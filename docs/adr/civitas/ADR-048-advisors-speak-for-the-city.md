# ADR-048: Advisors Speak for the City

## Status

**Accepted** - 2026-12-22

## Background

The Why? panel lists the engine's reasons as figures: "No residential building started: 12
zoned lots, 3 blocked by electricity (410 of 400 kW)". It is exact and complete, and it reads
like a log. A player learns more by hearing what the city says about itself and working out the
cause, the way a mayor hears it from staff, and goes to the map, the inspector or the budget
when they want the figures.

## Context

- The engine already explains itself through message keys with raw parameters
  (`messages.ts`), and through structured reports and changes: the development report's
  `taller` and lot blocks, utility reports, reliability alerts, bills, chambers, opinion, floods
  and agreements. Its reasons stay as they are; this record adds a layer that reads them.
- Lines must never claim what the state does not hold: no place, time or amount unless a
  parameter carries it.
- Command refusals answer a click and must stay immediate and literal.

## Decision

### A team, each with an area and a voice

Seven fictional advisors, each owning an area: treasury, power and water, streets and
transport, schools and health, planning and housing, environment, and politics. Each has an
invented name and a one-line personality, and resembles no real figure. Their names and lines
live in the locales (`advisors` in `resources/locales/en.ts` and `es.ts`), so a language can
give them their own voice.

### They pass on what people say

An advisor reports what neighbours, shop owners, teachers, builders and their own staff tell
them, and what they notice, rather than the engine's cause; the player joins the dots. A
problem line stays indirect ("developers keep coming to my office and leave with their plans
under their arm"), and so does advice: it says what people ask for ("developers ask for a couple
more blocks zoned along the streets, or more density where buildings already stand"), still
naming what is wrong and where. Where a wrong guess is costly, such as money running out, the
advice says plainly what closes the gap.

A **matter** is one thing an advisor can raise. Each has:

- the advisor who raises it and its tone: `problem`, `warning` (something ahead) or `good`;
- the engine sources that open it and the parameters its lines may use;
- three or four line variants per urgency level, picked by a hash of the matter and the period,
  so a replay says the same and the same problem does not always sound the same;
- a general variant for when no place is known, and a placed one only where a parameter names
  the place;
- one piece of advice, in the advisor's voice, shown when the player asks "What do you
  suggest?". It always names something the player can do, so nobody stays stuck.

### Urgency grows with time

A matter starts at urgency 1 when first noticed, rises to 2 when it has held for a full month,
and to 3 when it is severe by its own threshold (service under half, under a month of reserves,
a road closed). Lines get more pressing with urgency.

### Advisors may disagree

When the advice for a matter costs money and the treasury holds under six months of spending,
the treasurer adds a rejoinder to it; the politics advisor adds one when the advice needs a law
and the chamber would vote it down at today's approval. Rejoinders are lines of their own, keyed
by the pair.

### Quiet by default

At most three matters are open at a time, most urgent first, then oldest. A matter is spoken
once and again only when its urgency rises or a week has passed with it still open; it closes
when its source clears, with a good line where one fits. The advisors' button shows that
someone wants to talk; nothing pops up while the player builds.

### Figures stay where the player looks for them

Exact figures stay in the map views, the inspector and the budget. The inspector opens with a
line from the building's occupants and keeps its figures below. The Why? panel is replaced by the
advisors.

### Map from engine sources to advisors

| Source                                                                             | Advisor            | Matter                   | Tone                                     | Lines may use                     |
| ---------------------------------------------------------------------------------- | ------------------ | ------------------------ | ---------------------------------------- | --------------------------------- |
| `economy.largest-outflow`                                                          | treasury           | biggest-expense          | problem when the month's net is negative | reason, amount                    |
| `economy.largest-inflow`                                                           | treasury           | biggest-income           | good                                     | reason, amount                    |
| `renewal.worth-it`                                                                 | treasury           | renovation-pays          | good                                     | building, saving, days            |
| bill vote with reason `fiscal-emergency`                                           | treasury           | emergency                | warning                                  | reserve, spending                 |
| `utility.regional`, `utility.isolated` (served under 1)                            | power and water    | shortage                 | problem                                  | utility, served                   |
| `utility.at-capacity`                                                              | power and water    | line-full                | problem                                  | utility, served; place once named |
| `utility.at-largest`                                                               | power and water    | line-full-largest        | problem                                  | utility, served                   |
| `reliability.plant-failed`, `breakdown`                                            | power and water    | plant-down               | problem                                  | building                          |
| lot blocks `electricity`, `water`                                                  | power and water    | holding-back-growth      | problem                                  | utility                           |
| `reliability.road-failed`                                                          | streets            | road-closed              | problem                                  | —                                 |
| `reliability.potholes`                                                             | streets            | potholes                 | problem                                  | broken share, car damage          |
| `reliability.road-works`                                                           | streets            | repaved                  | good                                     | patched, resurfaced               |
| `reliability.month` (roads below 70%)                                              | streets            | wear                     | warning                                  | roads, maintenance paid           |
| lot blocks `noRoad`                                                                | streets            | no-road                  | problem                                  | —                                 |
| `migration.left.services-missing`                                                  | schools and health | families-leaving         | problem                                  | school, care                      |
| `migration.services.fewer-arrivals`                                                | schools and health | families-not-coming      | warning                                  | school, care                      |
| education and healthcare `unmet` (`unreached`, `full`)                             | schools and health | no-seat, no-care         | problem                                  | share                             |
| `stats.education.staff`, `stats.healthcare.staff` (regional > 0)                   | schools and health | staff-from-province      | warning                                  | regional                          |
| `development.started`                                                              | planning           | building                 | good                                     | zone, buildings                   |
| `development.stalled` with lot blocks `site`, `noDemand`, `funds`                  | planning           | developers-waiting       | problem                                  | zone                              |
| `development.stalled` with no free lot, and report `taller`                        | planning           | no-land, cannot-build-up | problem                                  | zone, missing                     |
| `migration.arrived`                                                                | planning           | newcomers                | good                                     | people                            |
| `migration.no-arrivals.no-vacant-dwelling`                                         | planning           | no-homes                 | problem                                  | —                                 |
| `migration.no-arrivals.no-open-job`                                                | planning           | no-jobs                  | problem                                  | —                                 |
| `migration.no-arrivals.region-pays-better`, `migration.left.region-pays-better`    | planning           | region-better            | problem                                  | people                            |
| `migration.left.savings-exhausted`                                                 | planning           | unemployment             | problem                                  | people, unemployed                |
| `reliability.month` (buildings below 70%)                                          | planning           | buildings-worn           | warning                                  | buildings                         |
| `flood` change                                                                     | environment        | flood                    | problem                                  | buildings, displaced              |
| land value effects lowering homes (noise, air)                                     | environment        | nuisance                 | problem                                  | source building                   |
| a park opening                                                                     | environment        | park                     | good                                     | —                                 |
| `bill` change: passed or failed                                                    | politics           | bill-passed, bill-failed | good / problem                           | bill command                      |
| `chamber` change: election due within 3 months, projection                         | politics           | election-ahead           | warning                                  | month, projected seats            |
| `chamber` change: last result                                                      | politics           | election-result          | good / problem                           | seats won and lost                |
| `opinion` change, approval falling                                                 | politics           | discontent               | warning                                  | approval trend                    |
| `agreement` change awaiting the player                                             | politics           | offer-waiting            | warning                                  | other government                  |
| `bill` change from an opposition bloc: announced, passed (veto window), overridden | politics           | opposition-bill          | warning                                  | sponsor, tax, vote date, effect   |

### Left to plain notices

Every `command.*` refusal answers a click and stays a plain notice beside the tool, in the words
it has today. The `lotBlocks.open` count and the `development` figures stay in the inspector and
map views.

### Facts the engine does not give yet

Lines use general variants until these exist; no line names a time of day:

- **Names for parts of the city**: districts have no names, so no line can say "the east side".
- **Lines close to full**: the utility report names full lines only, so "a line close to full"
  needs a load share per line.
- **Reserve months each month**: the fiscal-emergency figures reach only a bill's vote; a
  monthly reserve and spending would let the treasurer warn before a vote.
- **Exam results by year**: a "more passed than last year" line needs last year's results kept.
- **Congestion**: no message reports slow streets; a report of the busiest segments' delay is
  needed before the streets advisor can speak of traffic.

### Tests

A test lists every non-command message key in `messages.ts` and fails when one maps to no matter,
and another fails when any matter lacks a variant for an urgency level, its advice or its good
line in either language.

## Consequences

- The player reads the city through people and follows up in the views that hold the figures;
  the engine and its explanations stay as they are, and the advisors read them.
- Adding an engine message now also needs a matter and its lines in both languages, enforced by
  the tests.
- Lines stay honest by construction: a line can say only what its parameters carry, and the
  general variant covers what the engine does not yet know.
- The facts listed above become small engine additions, each unlocking more specific lines.
