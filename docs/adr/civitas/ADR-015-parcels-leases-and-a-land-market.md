# ADR-015: Parcels, Leases and a Land Market

## Status

**Accepted** - 2026-12-20

## Background

[ADR-011](./ADR-011-government-owned-land-leased-on-parcels-under-zoning.md) settled land
tenure: parcels and zoning work together, the government owns the land, and households,
businesses and developers hold the right to use a parcel for a limited term. It left the
mechanics open: how a parcel is stored, how leases are priced and paid, and how a developer
decides where to build.

Today the zoning layer is the whole land model. The development system scans every tile of the
map each day for a footprint wholly inside a zone and beside the regional road, and picks one at
random. There are no parcels, holders, prices or leases, and that scan is about three quarters
of the engine's run time on a 20-year headless run.

## Context

The simulation principles ask for:

- land ownership kept separate from zoning, jurisdiction, buildings and development rights;
- acquisition, sales, rentals, leases, subdivision and consolidation;
- developers who weigh land price, regulation, construction cost, demand, financing,
  accessibility and infrastructure;
- governments that acquire land, reserve corridors, develop their own land and lease it out;
- prices that respond to the market rather than to static tile values.

The engine's constraints shape the answer:

- tile layers hold one byte per tile, so a code stays below 256;
- a save is plain JSON, and derived structures are rebuilt on restore;
- money moves only through `world.transfer`, and balances stay non-negative except at the
  unbounded accounts;
- iteration is deterministic: insertion order, row order, named random streams.

Every price, rate and share named below is a documented field of the scenario's land policy or
of `WorldConfig`, not a constant in a formula.

## Decision

### Parcels

**A parcel is one axis-aligned rectangle of tiles**, stored in a table:

```ts
interface Parcel {
	/** "p-<n>", from world.nextId. */
	id: string;
	x: number;
	y: number;
	width: number;
	height: number;
	/** The government that owns the land; under freehold scenarios, any account's owner. */
	owner: string;
	/** Set while someone holds the right to use the parcel. */
	lease?: Lease;
	/** Set when a government holds the parcel back for a purpose, so nobody may lease it. */
	reservation?: { government: string; purpose: string };
}
```

- `WorldState.parcels: Record<string, Parcel>`. A tile → parcel index is derived on restore,
  like the building occupancy index, so a lookup is constant time and the save stores only the
  rectangles.
- **Unplatted land belongs to no parcel.** It is held by the government the scenario names as
  its territory's land owner, and nobody can lease it until it is platted.
- **Roads lie outside parcels**, as public right of way. A road may cross unleased government
  parcels, which it trims or splits; it is refused with `parcel-leased` across a leased one.
- **A building lies wholly inside one parcel.** `Building` gains `parcel`. A private parcel
  holds one building; a government parcel may hold several (a park beside a clinic).
- **Frontage** is the length of a parcel's edges that touch a road tile, in tiles; **depth** is
  its extent perpendicular to its longest frontage. Both are computed from the rectangle and
  the road layer, never stored.

### Zoning, jurisdiction, buildings and development rights

The four stay separate, and each has one home:

| Concept            | Where it lives                              | Who changes it                     |
| ------------------ | ------------------------------------------- | ---------------------------------- |
| Ownership and use  | `Parcel.owner`, `Parcel.lease`              | leases, sales, acquisition         |
| Zoning             | the `zoning` layer, a rule over land        | `zone` (urban-planning power)      |
| Jurisdiction       | territory `bounds`                          | the scenario                       |
| Buildings          | `buildings`, each naming its parcel         | construction, demolition           |
| Development rights | derived: zoning ∩ the lease's permitted use | rezoning, or a lease variation fee |

A lease names its **permitted use** (a zone), as a covenant. What may be built on a parcel is
what both its zoning and its lease allow; changing a leased parcel's use takes a rezoning and a
**variation premium**, the difference in appraised value between the two uses for the remaining
term, paid to the owner.

### Who holds land at the start of the Buenos Aires scenario

The scenario names a land owner per territory. In `ARGENTINA`:

- the **city government** (`g-ar-caba`) owns every land tile inside the capital's bounds;
- the **national government** holds two reservations: the regional highway corridor and the
  coastal strip where a port may stand, since it holds the `ports` power;
- **households, businesses and developers hold nothing** at the founding, because the city
  starts empty. A scenario that starts with buildings would grant their holders leases at
  founding, with the remaining term it chooses.

### Platting, subdivision and consolidation

- **Zoning plats.** Zoning unplatted land also cuts it into lots, using the scenario's lot
  pattern for that zone (frontage and depth in metres, for example 10 m × 30 m for houses):
  lots run back from each street edge, and leftover interior land stays one parcel per block.
  The `plat` command re-plats an area of unleased government land with any pattern.
- **`subdivide-parcel`** splits one rectangle in two along a row or column. The owner may split
  unleased land; a holder may split a leased parcel into two leases with the same terms.
- **`consolidate-parcels`** merges two parcels whose union is a rectangle, under one owner and
  one holder (or both unleased). Assembly of a larger site is a chain of consolidations.

### Leases and transactions

```ts
interface Lease {
	/** An account. */
	holder: string;
	use: Zone;
	/** Minutes since the founding. */
	startsAt: number;
	expiresAt: number;
	/** Paid when the lease starts. */
	premium: number;
	/** Paid every month. */
	groundRent: number;
}
```

Every flow is a `world.transfer`, so money is conserved:

| Flow                | From → to             | When                                            |
| ------------------- | --------------------- | ----------------------------------------------- |
| `land-premium`      | holder → owner        | a lease starts                                  |
| `ground-rent`       | holder → owner        | monthly, in the economy, before `upkeep`        |
| `lease-sale`        | buyer → seller        | a lease is assigned for its remaining term      |
| `variation-premium` | holder → owner        | a leased parcel's permitted use changes         |
| `compensation`      | government → holder   | the government acquires a lease before it ends  |
| `rent`              | households → landlord | today's per-dwelling rent, now at a market rent |

- **The nation sets the terms** (decided by the user). The lease term per use, and whether ground
  rent is charged, come from a tenure policy held by the national government (in `ARGENTINA`,
  under its `regulation` power); a land owner leases within it. Changing the policy changes new
  leases and renewals only.
- **Expiry renews automatically unless the government has plans for the land** (decided by the
  user). A scheduled `lease-expiry` event renews the lease for the policy's term when nothing
  blocks it. Three things block renewal, each a cause the page can show: the parcel's zoning no
  longer permits the lease's use (a house in what is now a commercial zone), the parcel is
  reserved, or a planned public work covers it (a highway on its route). A blocked lease reverts:
  the parcel and whatever stands on it return to the owner, which may demolish, lease the land
  again by tender, or use the building itself. What a renewal costs follows the tenure policy.
- **Resale is free** (decided by the user): a holder may assign a lease to any buyer for its
  remaining term, at a price the two agree, with no approval or duty by default (a per-game
  setting may add a duty or forbid resale).
- **Acquisition** (`acquire-lease`, urban-planning or infrastructure power) pays the holder the
  appraised value of the remaining term and the building, then ends the lease. Unleased
  government land needs no acquisition; land held by another government passes by a command
  that both hold the power for.
- **Reservation** (`reserve-land`) marks unleased parcels in an area for a purpose (a rail
  corridor, a school site). Developers skip reserved parcels; the reserving government builds
  on them or releases them.
- **Leasing to developers** (`offer-lease`) puts unleased parcels up for tender with a use and a
  term. Zoned, platted, unreserved government parcels are on offer by default under the
  scenario's standing policy, so growth needs no per-lot action from the player.

### Prices

Land has no static value. Its price clears where developers' bids meet the owner's ask, and
the inputs reach those bids through modelled mechanisms:

1. **Market rent per use.** A rent index per use (residential per m² of dwelling, commercial per
   m² of floor) adjusts monthly toward the scenario's target vacancy:
   `index × (1 + RENT_ELASTICITY × (targetVacancy − vacancy))`, capped at a maximum monthly
   change. It starts at today's `rentPerSquareMeter`.
2. **Accessibility as commuting cost.** The map is divided into districts (one per layer chunk).
   Weekly, road distances between district centres are measured on the road graph, and each
   district's expected commuting cost is the job-weighted distance to every district times the
   scenario's cost per kilometre and trips per month. A dwelling's rent is the index plus the
   commuting cost it saves over the most expensive occupied district: households pay for the
   time and money they save travelling. Services (schools, clinics, parks) join the same sum
   when those systems produce reachable capacity.
3. **Infrastructure.** Expected revenue is scaled by the efficiency the parcel's road component
   would give (connection and utility service), and a type whose load the network's headroom
   cannot carry is not appraised.
4. **Regulation.** Zoning and the lease's permitted use decide which types are appraised; the
   lease term decides how many months of income count; the premium policy decides the ask.

**Bids** are residual land values (below). **Asks** come from the owner's policy:

- `tender` (default): the reserve price is `reserveShare × assessedValue`, where the assessed
  value is the latest premium per m² paid in the same district and use, moved by the rent
  index since; with no comparable, the owner's own appraisal. The highest bid at or above
  the reserve wins and pays its bid.
- `posted`: the owner sets a premium per m² per use and district, a policy lever.

`reserveShare` of 0 gives land away; 1 captures the full residual for the government.

### How a developer evaluates a site

The development system evaluates **parcels on offer**, never tiles. For each parcel with
frontage on the regional road component and each catalog type its rights allow, whose
footprint and site requirements fit, an appraisal (`appraisal.ts`, pure) computes:

```text
revenue    = rentable area × expected rent × (1 − expected vacancy) × efficiency
           (commercial and industrial: expected operating surplus of the firm)
income     = revenue − upkeep − ground rent − expected utility bills
value      = income × annuity(monthly discount rate, months left on the lease)
cost       = construction + earthworks to grade the footprint + financing
financing  = cost × ((1 + monthly rate)^(construction months / 2) − 1)
bid        = value / (1 + developer margin) − cost
```

- Expected vacancy comes from current vacancy plus units under construction against measured
  demand, so developers stop when the market is supplied rather than at a fixed cap.
- The developer takes the parcel and type with the largest `bid − ask`, ties broken by parcel
  id, while its account covers `cost + ask`. Choosing by value replaces the random site draw.
- **Financing** is equity only until a lender exists: the developers' balance must cover the
  whole outlay, and the discount rate stands for its opportunity cost. Loans arrive with banks.
- Every parcel considered and rejected yields a structured cause for the diagnostics the page
  reads: `no-frontage`, `use-not-permitted`, `site-unsuitable`, `network-full`,
  `bid-below-reserve` or `insufficient-funds`.
- Government buildings follow the same rule: `place-building` needs an unleased parcel owned
  by, or reserved for, the acting government.

This replaces the rule "any footprint wholly inside a zone that touches the regional road".

### Per-game settings

Gameplay rules with no single right answer are chosen per game, at setup, and saved with it.
A scenario supplies the defaults; a player may change them for a new game.

| Setting            | Options                                                  | Default                                      |
| ------------------ | -------------------------------------------------------- | -------------------------------------------- |
| Land tenure        | leasehold on government land, freehold                   | leasehold                                    |
| Lease length       | years per use                                            | 99 residential, 60 commercial, 30 industrial |
| Lease renewal      | automatic unless the government has plans, always revert | automatic unless the government has plans    |
| Renewal price      | a premium for the added years, free                      | a premium for the added years                |
| Lease resale       | free, with a transfer duty of a set rate, forbidden      | free                                         |
| Ground rent        | none, a monthly share of the premium                     | none                                         |
| How land is priced | tender against a reserve, prices the government posts    | tender against a reserve                     |
| Reserve price      | a share of the assessed value, 0 to 1                    | 1                                            |

Rents always come from the market index; a fixed rent would make the land market inert.

A new game offers the presets "Realistic", "Relaxed" and "Sandbox", each a full set of these
settings, with an advanced panel to change any one of them (the user's answer, 2026-12-20).

### What the player sees

The user chose that land runs on its own. Zoning cuts lots, the lots go to tender under the
standing policy, and developers bid, with no action needed per lot. The player sets land
policy (the settings above, reserves and lot patterns), and can act on any single lot from its
info panel: see its lease, holder, permitted use and last price, re-plat or reserve it, offer
it, or acquire its lease.

### Migration of saves

One save version (the next free one after the queued integer-money and history changes):

- every existing building gets a parcel equal to its footprint, owned by the city government;
- private buildings get a lease to their owner for the full term of their use, with a premium
  and ground rent of 0: a grandfathered right, so no money moves and the books still balance;
- government buildings' parcels stay unleased, owned by the building's government;
- zoned, unbuilt land is platted with the scenario's lot patterns, so growth continues;
- the rent index starts at the save's `rentPerSquareMeter`.

### Performance

- **Sparse storage**: only platted land has parcels; the save holds rectangles, and the
  tile → parcel index is derived.
- **No per-tile scans**: development walks a set of offered parcels kept in step by the commands
  and events that change it. Appraisal is per parcel and type, and the commuting-cost table is
  per district pair, refreshed weekly in O(districts × road tiles).
- **Bounded daily work**: a day appraises at most the scenario's `appraisalsPerDay` parcels,
  rotating through the offer set in id order, so a large map costs no more per day than a
  small one.

## Consequences

### Positive

- **Land behaves like a market**: premiums and rents respond to demand, access, service and
  regulation, and the government earns from its land.
- **Developers explain themselves**: every start and every refusal has a computed reason.
- **The daily tile scan goes away**, the engine's largest cost today.
- **The plat → lease → build chain** gives the player levers the principles ask for: lot sizes,
  reserves, premiums, corridors and acquisition.

### Negative

- **More state and flows**: parcels, leases, expiries, five new transaction reasons and a market
  system.
- **Rectangles only**: an L-shaped assembly is two parcels, and irregular lots wait for a
  different representation.
- **One aggregate developer** bids its full residual less a margin; competition between firms
  waits for several developer accounts.
- **Tuning**: discount rate, margin, elasticity and commuting costs change growth speed and
  must be calibrated with headless experiments.

### Neutral

- **Rent still flows to building owners**; the land's share now reaches the government through
  premiums and ground rent.
- **Freehold scenarios** set the land owner to private accounts and leases to none; the same
  appraisal prices a sale instead of a premium.

## Implementation Plan

Each step is one `feat(civitas)` commit, spec first: its tests land red, then the code.

1. **Parcel geometry.** New `app/services/simulation/parcels.ts` (split, merge, frontage, depth,
   lot patterns over a rectangle) and `parcels.test.ts`. Pure, new files only.
   _No collision; can start now._
2. **Appraisal.** New `appraisal.ts` (annuity, financing, residual bid, expected vacancy) and
   `appraisal.test.ts`, pure functions over plain numbers. _No collision; can start now._
3. **Parcels in state.** `types.ts` (`Parcel`, `Lease`, `Building.parcel`, land policy),
   `world.ts` (`addParcel`, `removeParcel`, `parcelAt`, derived index, `migrateState` step),
   `changes.ts` (`parcel` and `parcel-removed` changes), `scenario.ts` (land owners, lot
   patterns, policy); tests in `world.test.ts` (migration, restore rebuilds the index,
   determinism). _Collides with integer money (centavos) and history: both change `types.ts`,
   `world.ts` and the save version. Schedule after them._
4. **Platting and parcel commands.** `commands.ts` (`plat`, `subdivide-parcel`,
   `consolidate-parcels`, `reserve-land`, `zone` plats, `build-road` trims and refuses
   `parcel-leased`, `place-building` needs a parcel) and `commands.test.ts`. _Collides with the
   elevation and site rules in `commands.ts`; schedule after them._
5. **Leases and their flows.** `commands.ts` (`offer-lease`, `assign-lease`, `acquire-lease`),
   `engine.ts` (`lease-expiry` in `handleEvent`), `systems/economy.ts` (`ground-rent`),
   tests for each flow and a long-run money conservation test. _Collides with integer money in
   `economy.ts`; after it._
6. **Land market system.** New `systems/market.ts` (rent index, district commuting costs,
   assessed values), registered in `engine.ts` before `economy`; `economy.ts` reads market rent;
   `market.test.ts`. _Collides with cause-driven migration, which compares disposable income
   after rent: land the market first or give migration a rent helper both use._
7. **Developers appraise parcels.** `systems/development.ts` swaps `findSites` for the offer set
   and the appraisal; `development.test.ts` covers bids, reserves, every rejection cause and the
   absence of tile scans (a call-count test on `TileLayer.get`). _Collides with site rules
   (`checkSite`, earthworks pricing) and diagnostics (stall causes); after both, emitting
   through the diagnostics format._
8. **Documentation.** `simulation-rules.md`, `world-model.md`, `decisions.md`; for
   civitas-docs. **Renderer**: parcel outlines, lease details in the inspector, the new
   commands as tools; for civitas-ui once step 4 lands.

## Alternatives Considered

### A parcel-id tile layer and a parcel table

A 32-bit layer holding each tile's parcel id, beside the same table.

- **For**: any shape, including L-shaped assemblies and lots along curved streets later.
- **Against**: a second layer format (tile layers are one byte today), a larger save, and
  frontage and depth need a scan of each parcel's tiles. Subdivision needs a rule to say where a
  shape is cut.

### Polygons

Each parcel a polygon in metres.

- **For**: real cadastral shapes, independent of the tile grid.
- **Against**: point-in-polygon and overlap tests everywhere a tile is checked, robust geometry
  for splits and merges, and a mismatch with tile-aligned buildings and roads.

### Keep zoning as land and add a price layer

A per-tile land value layer, updated from demand.

- **For**: small change.
- **Against**: violates ADR-011 and the principles: no ownership, no leases, prices as tile
  values, and the tile scan stays.

**Recommendation**: rectangles, as decided above. They match tile-aligned buildings and roads,
give frontage and depth directly, keep saves small and make subdivision a single cut. The
id-layer remains the path if irregular lots become necessary, and the parcel table survives that
change unchanged.

## References

- [ADR-011](./ADR-011-government-owned-land-leased-on-parcels-under-zoning.md): land tenure.
- [ADR-010](./ADR-010-integer-money-in-centavos.md): amounts are integers in centavos.
- [ADR-008](./ADR-008-save-versions-and-migrations.md): save versions.
- `apps/civitas/docs/design/simulation-principles.md`, "Land Ownership and Real Estate".
- `apps/civitas/docs/design/architecture-and-buildings.md`: lot subdivision and assembly.
- `apps/civitas/docs/design/national-infrastructure.md` §7: land value near stations.

## Notes

Decided on 2026-12-20, under the user's rule that internal design is settled by
recommendation and gameplay rules in doubt become per-game settings:

- **Parcel shape**: rectangles, as recommended.
- **Lease terms**: as the user answered (the nation sets terms, automatic renewal unless the
  government has plans for the land, free resale), with lengths, renewal price, resale and
  ground rent as per-game settings.
- **Prices**: market rents always; tender against a reserve by default, posted prices as a
  per-game setting.

Land valued on the rent residents pay was built on 2026-12-22, as the user approved:

- **`landValuation` is `rent-paid` in new games** and `list-rent` in saves from before it.
  Under `rent-paid`, a site's appraisal multiplies list rent by the share of it households paid
  in cash last month (`stats.paidRentShare`), times the town's wage level. Owners pay no rent
  and poorer classes share homes, so households pay about half of list.
- **A small town is left as it was.** The new valuation phases in linearly from 5,000 residents
  (`VALUATION_START`) to 15,000 (`VALUATION_FULL`), so a new town's land premiums in its first
  years stay as they were.
