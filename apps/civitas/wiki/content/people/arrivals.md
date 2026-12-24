---
title: Why people come and go
aliases: [Migration]
---

People move in when there is an empty home, an open job and more money left at the end of the month than elsewhere in the region. They leave when one of those things fails.

The Advisors window gives the week's reason, and the City window has the figures behind it, under Moves.

## What brings a family

**A home and a job.** Each week at most {{percent world.DEFAULT_CONFIG.migration.arrivalShare}} of the empty homes fill, and never more than there are open jobs for. Jobs in the region count: {{world.DEFAULT_CONFIG.connections.regionalJobs}} of them are open to your residents from the first day, so a new city can start with homes alone.

**A rent it can pay.** A family that could not pay even your cheapest empty home stays where it is. See [[Housing]].

**Money left over.** A family takes its wages and subtracts rent, taxes and bills. A child without a place in a school costs it {{money world.DEFAULT_CONFIG.prices.schoolShortfall}} a month, care it cannot get counts against you too, and a park nearby counts in your favour. It compares what is left with the {{money society.regionKeeps}} a family keeps in the region. When both are the same, half of the families choose your city.

**Schools and care.** In a village few people expect them. At {{service-pull.FELT_RULES.scale}} residents they weigh half of what they will in a big city, and they keep growing in weight. Bad news takes about {{service-pull.FELT_RULES.fallWeeks}} weeks to spread and good news about {{service-pull.FELT_RULES.riseWeeks}}, so build before the shortage is felt.

**Clean streets.** Poorer families still come for work to a city with uncollected waste. Better-off ones do not.

Each newcomer brings {{money world.DEFAULT_CONFIG.prices.migrantSavings}} in savings.

## What makes a family leave

- **No work and no savings.** People without a job leave when the city's households have less than a month's costs saved.
- **Rent it cannot bear**, with no cheaper home to move to.
- **Better pay in the region.** The first families go when the region leaves them {{money society.leadStart}} more a month than you do, and at {{money society.leadAll}} more all of them want to.
- **No schools or care**, more and more as the city grows. The better-off go first.
- **Waste nobody collects.** Again the better-off go first.

Only {{percent world.DEFAULT_CONFIG.migration.departureShare}} of the families with a reason to go do so each week, so you have time to fix what is wrong. Those who leave take their savings.

<notice kind="tip">

Nobody arriving? Look at Vacant dwellings and Open jobs in the City window. If one of them is zero, that is the whole reason.

</notice>
