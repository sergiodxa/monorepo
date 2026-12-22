# ADR-054: Growth that feeds itself, with a capped rate

## Status

Proposed

## Context

A well-run city stopped at about 1,450 residents, whatever its player did. Probes with a scripted
player that zoned, added plants and services and relayed full mains showed why:

- The outside market for the city's industry was a constant, 400 jobs, and nothing raised it.
- Homes are built for open jobs and industry for idle workers, and the only seed between them was a
  fixed regional labour pool of 40, so growth trickled.
- Regional jobs and labour (120 and 40) stayed the same at 500 residents and at 50,000.

The user's rule is that a city gains more residents each year as it grows, until something the
player can act on binds (land, density, power, water, roads, services, housing cost or money), and
that Why? names it. Targets for a well-run city at normal pace: about 1,000 residents by year 2,
10,000 to 15,000 by year 10, about 100,000 by year 20 and a million near year 40.

## Decision

A new game setting, `growthPace`, chooses how the city's outside demand behaves: `fixed` (the
constant market and connections, as before), `slow`, `normal` or `fast`.

- **The outside market follows the city.** `exportMarket.jobs` is saved state. Each month it moves
  towards a ceiling of `max(base, 0.5 × residents)`, by at most the yearly rate cap over twelve, and
  falls towards it at the same pace when the city shrinks. A city that grows earns a larger market;
  one that stalls stops raising it; one that loses residents loses demand gradually.
- **The rate is capped, never the size.** The yearly cap is
  `0.12 + 0.18 / (1 + (residents / 60,000)²)`: about 30% until a city reaches tens of thousands,
  28% at 20,000, 17% at 100,000 and 12% at a million. Followed from 1,000 residents at year 2, it
  gives about 8,000 at year 10, 80,000 at year 20 and a million near year 40. `slow` takes two
  thirds of it and `fast` one and a half times.
- **The region scales with the city.** Regional jobs become `max(base, 0.05 × residents)` and the
  regional labour pool `max(base, 0.1 × residents)`, so the first homes and jobs no longer wait on
  a pool of 40.
- **Leaving is gradual.** At a growing pace at most a quarter of a percent of residents leave in a
  week, about 1% a month, whatever the cause. A city that loses its jobs, its water or its
  services shrinks over seasons, and its player has months to repair the cause before it empties.
- **A better-paid region lures a share, not everyone.** Households' moving costs spread half
  either side of the configured cost, so the share the region's lead pays to move rises evenly
  from none to all, half where the lead repays the configured cost. A city near that line loses
  a steady share each week and settles at a size, at every pace.
- **Water shortages close jobs over months.** At every pace, a workplace's jobs follow the water
  that rationing leaves it, not the hour's service. When the mains fall short, the workplaces
  drawing the most water per job close first, enough to cover what workplaces lack, by at most
  1/180 of their jobs a day: six months for a full closure. Jobs come back within a month once the
  water returns. Residents complain first through approval, then jobs thin out, then people leave,
  so a dry season costs a few months' closures and the city stops swinging with the river.
- **Developers plan on water a dry month delivers.** River intakes count for their share of the
  river's firm allowance, what it allows with half its driest normal month's rain, and wells for
  what the aquifer yields today. A city on river water alone stops growing near 8,600 residents
  until it adds wells or an estuary intake; it no longer grows on wet months' water and loses it
  every dry season.
- **Developers build on credit.** At a growing pace a developer that holds 30% of a building's
  outlay borrows the rest from outside lenders, for a site development already found paying for
  itself. Businesses repay monthly, interest at 8% a year and a tenth of the principal a year;
  what they cannot pay waits as arrears and stops new credit until paid. Money only moves by
  transfers, so nothing is created. A young city's first developers hold almost nothing, and
  this lets them build: a well-run city reaches about 900 residents in two years instead of 470.
- **Profits reach their owners.** At a growing pace businesses keep six months of their own
  spending as a reserve and each month pay a quarter of anything above it as dividends: 80% to
  the city's households and 20% to owners outside it. Profits then circulate through households'
  spending and savings instead of piling up in businesses' funds.
- `fixed` keeps the configured constants, so games created before this decision play as they did.
  Saves from before it take `fixed` and a market equal to their configured one.

Presets keep `fixed` until the growth curves for `slow`, `normal` and `fast` are accepted.

## Consequences

- Growth is limited by what the player builds and by the rate cap, so a neglected city grows less
  and a well-run one reaches the cap.
- The market, labour and regional jobs no longer cap a large city; land, networks, services, housing
  cost and money are what slow it, and Why? names them.
- Smoothing arrivals, power that fails gradually, and the city's money sinks are separate steps
  of the same work.
