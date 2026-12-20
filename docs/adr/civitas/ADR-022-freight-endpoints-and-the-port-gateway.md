# ADR-022: Freight, Market Endpoints and the Port as a Trade Gateway

## Status

**Accepted** - 2026-12-20

## Background

national-infrastructure.md §3 asks that a new city connect to external roads, logistics, goods
markets and suppliers. These are aggregated market endpoints with finite capacity, prices,
transport costs and reliability, connected to real cities and producers later. §9 asks that
ports act as trade gateways with fixed and operating costs, capacity limits, transport access
and environmental costs, and that cities not each be self-sufficient in trade infrastructure.
§18 lists freight accessibility and supply-chain bottlenecks among the dashboards.

Today industry exports `exportsPerWorker` a month, paid by one unbounded external account.
Industrial demand is capped by `industrialMarket` jobs. Nothing is carried anywhere, so a
factory beside the highway and one at the far end of the map earn the same. The port is a
building with site rules (coastal, low, flat) and no function. Ports are a national power in
the Buenos Aires scenario.

## Context

- [ADR-020](./ADR-020-accessibility-trip-demand-and-congested-assignment.md) assigns truck
  trips with car trips and reserves a `freight` purpose for this record.
- [ADR-019](./ADR-019-roads-as-a-segment-graph.md) and
  [ADR-018](./ADR-018-condition-maintenance-and-scheduled-failures.md): heavy vehicles wear
  roads more than cars.
- The external market is a placeholder until foreign countries are simulated (settled with the
  user). Regions and aggregate neighbours are being designed by civitas-gov, and coastlines and
  waterways by civitas-geo.
- Money moves only through transfers; amounts are integer centavos
  ([ADR-010](./ADR-010-integer-money-in-centavos.md)).

## Decision

### Goods at aggregate level

- **One commodity class first**, `general-goods`, measured in tonnes. Later classes (bulk,
  containers, refrigerated, construction materials) are catalog entries with their own value
  density, handling and vehicle, behind the same flows.
- **Production**: an industrial building's output in tonnes a day is its filled jobs ×
  `tonnesPerWorker`, a capability beside `exportsPerWorker`, which becomes the **value** per
  tonne at the market (data per class).
- **Consumption**: commercial floor area sells goods to households, needing
  `RETAIL_TONNES_PER_M2` of supply a day. Construction draws materials in tonnes from its cost.
  Local production supplies local demand first, the remainder comes from endpoints, and the
  surplus goes to them.

### Market endpoints

Each external connection that carries freight becomes an **endpoint**:

```ts
interface MarketEndpoint {
	/** "me-<n>": the highway entry, the port's quay, a rail freight terminal, a neighbour. */
	id: string;
	/** The zone it enters through (ADR-020). */
	zone: string;
	/** What the market pays for a tonne sold and charges for a tonne bought, by class. */
	prices: Record<string, { sell: number; buy: number }>;
	/** Cost of carrying a tonne between the endpoint and the world market beyond it. */
	linehaulPerTonne: number;
	/** Tonnes a day it can handle in each direction; the port's comes from its berths. */
	capacity: number;
}
```

- **The highway entry** is the first endpoint, with a high `linehaulPerTonne` (road to a
  distant hub) and the capacity the motorway's lanes give it for trucks.
- **The market is finite in price, not only in volume.** The cap `industrialMarket` is
  replaced by a demand curve per endpoint: the price falls by `EXPORT_PRICE_ELASTICITY` as the
  city sells more. Industrial expansion stops where the price no longer covers cost, a
  mechanism instead of a cap.
- **Routing goods**: each producing or consuming zone ships through the endpoint with the
  lowest delivered cost: price, linehaul, the endpoint's handling charge, and the road leg's
  generalised cost for a truck from ADR-020's skims. Ties break by endpoint id.

### The port as a gateway

- **The port building gains capabilities**: `berths`, `tonnesPerBerthDay`, `storageTonnes`,
  and `jobs` already present. An operating, connected port adds a sea endpoint whose
  `linehaulPerTonne` is low (sea freight) and whose capacity is its berths × throughput, less
  ADR-018's condition.
- **Throughput over capacity queues**: when cargo routed to the port exceeds capacity, ships
  wait. The delivered cost rises with `PORT_QUEUE_COST` per tonne a day of excess, so cargo
  shifts back to the road endpoint at the margin. The queue is a stock, saved, drained by
  capacity.
- **Port charges** per tonne, set by the owner or operator (`set-port-charges`), are paid by
  businesses to the port's account as `port-charges`. The national government owns the port in
  `ARGENTINA` (it holds `ports`); operation by a private concession is a later §17 row.
- **The port's road access matters**: every tonne through the quay is truck trips on the roads
  to the port gate, assigned by ADR-020, so a port with one narrow access street congests it,
  and the congestion raises the port's delivered cost. That is the land-side bottleneck the
  design asks for, with no extra rule.
- **Environmental costs** (noise, pollution) are emitted when civitas-geo's environment layers
  exist.

### Flows of money

| Flow           | From → to               | Basis                                                        |
| -------------- | ----------------------- | ------------------------------------------------------------ |
| `exports`      | external → businesses   | tonnes sold × endpoint price (replaces per-worker revenue)   |
| `imports`      | businesses → external   | tonnes bought × endpoint price                               |
| `freight`      | businesses → external   | linehaul per tonne, and truck operating cost on the road leg |
| `port-charges` | businesses → port owner | tonnes through the port × charge                             |
| `tolls`        | businesses → collector  | truck crossings of tolled segments (ADR-019)                 |

Freight cost reaches development through the appraisal only: a firm's expected operating
surplus subtracts its delivered freight cost, so a site near the port or the highway bids
more for land ([ADR-015](./ADR-015-parcels-leases-and-a-land-market.md)).

### State, owner and order

- **`logistics`**, a new weekly system before `traffic`. It owns goods balances per zone, the
  endpoints' queues and the monthly accruals, and writes the freight origin–destination table
  that `traffic` assigns. It reads buildings and the previous week's skims.
- **The economy** bills the accruals monthly.
- **Saved**: endpoints (scenario data plus the port's derived one, rebuilt on restore), queues,
  accruals and the freight table, since `traffic` reads it before the next `logistics` run.

### Save migration

One save version: the highway entry becomes the first endpoint with prices that reproduce
today's revenue per worker at today's output, and the port, if built, gains its endpoint. A
migration test asserts that a migrated city's first month of exports is within
`MIGRATION_REVENUE_TOLERANCE` of the old formula.

### Diagnostics

- **Why a factory earns less**: its delivered cost split into price, linehaul, road leg,
  tolls and port charges.
- **Supply-chain bottlenecks**: an endpoint at capacity (`endpoint-full`), a port queue in
  days (`port-queue`), a congested access road (ADR-020's cause on the gate's segments), and
  the market's falling price (`market-saturated`).
- **History**: tonnes by endpoint and direction, port utilisation, queue days, freight cost per
  tonne.

### Renderer

- Endpoints drawn as markers at the map's edge and the quay, with their throughput.
- A **freight overlay**: truck flow on segments, shown separately from cars.
- The port's inspector: berths, utilisation, queue, charges, revenue.

### Performance

- Zones and endpoints, not buildings, are the units: goods balances are summed per zone once a
  week, then routed over endpoints (a handful) per zone.
- Truck trips join ADR-020's weekly assignment, at no extra shortest-path cost.

## Consequences

### Positive

- **Location matters for industry** through freight cost, and the port matters for what it
  physically does.
- **The market cap becomes a price**, so expansion stops for a reason the page can show.
- **Bottlenecks emerge** at the gate, the quay and the market.

### Negative

- **One goods class** hides the difference between bulk and containers until more classes
  exist.
- **Endpoint prices are scenario data** that need calibration, and stay placeholders until
  foreign countries are simulated.

### Neutral

- **Airports** follow the same endpoint shape for passengers and air cargo, later.

## Implementation Plan

Each step is one `feat(civitas)` commit, spec first.

1. **Freight maths.** New `logistics.ts` (goods balance per zone, delivered cost, endpoint
   choice, queue, price curve) and tests. _No collision; can start now._
2. **Endpoints in state** and the highway endpoint; migration with the revenue tolerance test.
   _After integer money; coordinate with civitas-gov's regions and civitas-geo's coasts on
   where endpoints come from._
3. **The logistics system** and truck trips into `traffic`. Tests: a factory far from the entry
   earns less; trucks load the access road. _After ADR-020 step 3._
4. **The port gateway**: capabilities, sea endpoint, queue, charges; tests for diversion at
   capacity and for congestion at the gate.
5. **Economy flows** and a long-run money conservation test; renderer overlay (civitas-ui).

## Alternatives Considered

### Keep revenue per worker and add a transport cost per tile of distance

- **For**: small.
- **Against**: distance is not travel cost; ignores congestion, the port and capacity.

### Firm-level supply chains with inventories

- **For**: rich logistics, shortages per firm.
- **Against**: cost and complexity far beyond what aggregate cities and the current economy
  need; it can grow from this model by adding classes and stocks.

**Recommendation**: aggregate goods in tonnes routed through endpoints, as decided above.

## References

- `apps/civitas/docs/design/national-infrastructure.md` §3, §9, §16, §18.
- [ADR-012](./ADR-012-one-detailed-city-and-aggregate-neighbours.md),
  [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md),
  [ADR-018](./ADR-018-condition-maintenance-and-scheduled-failures.md),
  [ADR-019](./ADR-019-roads-as-a-segment-graph.md),
  [ADR-020](./ADR-020-accessibility-trip-demand-and-congested-assignment.md).

## Notes

The user leaves engine structure to the recommendations (2026-12-20), so this record adopts a
price that falls as the city sells more. The page shows that price and why expansion stopped.
It has no player-facing question.
