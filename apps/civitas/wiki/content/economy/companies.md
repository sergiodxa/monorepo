---
title: Companies
aliases: [Developers]
---

Companies build and own almost everything in your zones: homes, shops, offices and industry. You draw the zone; they decide when to build in it, with their own money.

## What they build

Every day they look at what the city lacks.

- **Homes**, when there are open jobs and few empty homes.
- **Shops and offices**, when residents can support more than there are. See [[Shopping]].
- **Industry**, when there are people to work in it and room in the outside market, which buys the work of {{world.DEFAULT_CONFIG.connections.industrialMarket}} people. A city founded with the rule City growth set to slow, normal or fast sells more as it grows.

If nothing goes up, open Zones in the City window: it says how many empty lots are ready and what holds the others back. [[How the city grows]] explains each reason.

## Where their money comes from

They earn rent, what residents buy and what industry sells outside. Every worker in industry sells a fixed amount each month:

<page-list category="Industry" columns={["exportsPerWorker", "jobs", "cost"]} />

They pay wages, upkeep, bills, fuel and [[Taxes|the business tax]]. All the companies of the city share one purse, which starts with {{money world.DEFAULT_CONFIG.startingInvestment}}. When it is low, they build less and the lots wait for funds.

## Helping them

- **Bring customers and workers.** An empty building sells nothing and still costs them upkeep.
- **Keep the power and the water on.** A building with half the electricity it needs has half its workers, and sells half.
- **Go easy on the business tax.** They pay it on what they sell, even when they earn little.

## When a company asks you for land

From {{firm-requests.PRIVATE_UNIVERSITY_FROM}} residents, and if enough families can pay its fees, a firm offers to open a [[Private university]]. It pays for everything and you only choose the place. You have {{firm-requests.FIRM_REQUESTS.private-university.openMonths}} months to answer. If you say no, it does not ask again for {{firm-requests.FIRM_REQUESTS.private-university.declinedYears}} years.
