# ADR-040: Sanitation and Stormwater as a Utility with Capacity

## Status

**Accepted** - 2026-12-20

## Background

national-infrastructure.md §12 asks for sewer and wastewater treatment systems and stormwater
drainage, tracked by capacity, maintenance, energy and environmental impact, and says sanitation
must not be a cosmetic coverage layer: inadequate service affects habitability, health, provider
costs and economic activity through explicitly modelled assumptions. Today a building's water
leaves the simulation when it is metered: there are no sewers, no treatment, no drains, and
nothing happens to the water a city uses or the rain that falls on it.

Buenos Aires shows every case the model needs: a historic core with combined sewers that
overflow in storms, outer districts with separate networks, neighbourhoods still on cesspits
(_pozos ciegos_) that leach nitrate into the shallow aquifer, an estuary that receives the
outfalls, and buried streams whose drains decide where a storm floods.

## Context

- **Utility networks are becoming graphs of their own.**
  [ADR-023](./ADR-023-utility-networks-of-their-own.md) proposes electricity and water as
  segment graphs on [ADR-019](./ADR-019-roads-as-a-segment-graph.md)'s kernel, laid with each
  street by default, and leaves wastewater and stormwater as "more networks on the same kernel".
  Sewers and drains also need elevation: a gravity sewer only flows downhill.
- **Wastewater is water that was delivered.** The meter already knows each building's water
  use; wastewater is its return share.
- **Drainage capacity is what [ADR-038](./ADR-038-floods-and-hazards-as-seeded-events.md)
  reads** to decide how much of a storm floods a basin.
- **Health and desirability have owners**: the health model and the household choice model.
  Sanitation produces exposures and service levels for them, as
  [ADR-039](./ADR-039-emissions-spread-as-derived-fields.md) does for pollution.

## Decision

### Sewers and drains as two networks on the utility kernel

ADR-023's `utilities` state is keyed by network name, `electricity`, `water`, `sewer` and
`drain`, each `{ nodes, segments }` with ADR-023's segment shape; ADR-023's own save version adds
all four, with sewer and drain empty. Segments stay undirected in the kernel, and its component
and dirty-solve helpers take a network name. Sewer and drain designs are catalog data:

| Network | Design         | Carries                          | Capacity                             |
| ------- | -------------- | -------------------------------- | ------------------------------------ |
| sewer   | sanitary sewer | wastewater                       | m³ a day                             |
| sewer   | combined sewer | wastewater and the rain it takes | m³ a day, and a design storm in mm/h |
| sewer   | trunk sewer    | wastewater between districts     | m³ a day                             |
| drain   | storm drain    | rain off its contributing area   | design storm in mm/h                 |
| drain   | storm trunk    | a basin's rain to its outlet     | m³/s                                 |

- **Gravity first.** A sewer or drain segment flows from its higher end to its lower end by the
  elevation layer, a direction the sanitation solve derives and never saves; a segment laid
  uphill needs a **lift station**, a building whose footprint touches a sewer node, as a
  substation joins two electricity networks, and which draws electricity per m³ lifted, so sewering the barranca's foot from the plateau is cheap and
  the reverse costs power, and a power cut stops the lift.
- **Streets bring pipes by policy.** A mechanism of its own, `street-sewers`, beside the
  `street-utilities` mechanism for power and water: under `street-sewers/separate` (in force
  when no policy is) a new street lays a sanitary sewer and a storm drain, under
  `street-sewers/combined` a combined sewer, and under `street-sewers/none` neither.
  `build-road` reads both mechanisms, and `build-pipe` lays or upgrades pipes alone.
- **A building is sewered** when a sewer segment runs along its footprint's edge, the same edge
  rule ADR-023 uses for water.

Wiring sanitation waits for ADR-023's utility networks rather than building an interim tile
layer that would need a migration of its own.

### Wastewater: collection, treatment and outfall

Each hour the `utilities` system, after water, solves sanitation per road component:

1. **Generated wastewater** of each building = its delivered water × its `wastewater` return
   share, with the loads of [ADR-039](./ADR-039-emissions-spread-as-derived-fields.md).
2. **Collection**: a sewered building's wastewater enters its sewer component and flows
   downhill, through lift stations where the network climbs. A building without a sewer along
   its edge uses **on-site sanitation**.
3. **Treatment**: `treatmentPlant` building types on the component declare `treatment` in m³ a
   day and a `treatmentLevel` (primary, secondary, tertiary: a technology under
   [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md)) that sets the share of each
   load they remove, and they draw electricity per m³. Collected flow beyond treatment capacity,
   or on a component with no plant, is discharged **untreated**.
4. **Outfall**: every component's treated effluent and untreated overflow leaves through an
   `outfall` building beside water, into the water body it touches, as loads on that body's
   pollutant stocks. A component with sewers and no outfall backs up: its sewered buildings get a
   sanitation service of 0 with the cause `no-outfall`.

A building's **sanitation service** is the share of its wastewater collected and treated, a
derived value beside its electricity and water service.

### On-site sanitation

An unsewered building's wastewater goes into the ground. Its soil
([ADR-037](./ADR-037-soil-layer-and-finite-resource-deposits.md)) absorbs up to
`onSiteSanitation × footprint area` a day; the rest **overflows** to the surface. What soaks in
returns to the unconfined aquifer as recharge and carries its nitrogen load into the aquifer's
nitrate stock ([ADR-036](./ADR-036-seasonal-climate-and-water-sources.md)). Where the
water table is within `SEPTIC_MIN_DEPTH` of the ground, absorption fails. So on-site sanitation
works for low densities on permeable, dry ground and fails for apartments on wet alluvium, by the
same arithmetic.

### Stormwater drainage

A basin's **drainage capacity** is the rain it can carry off: each storm drain and combined
sewer segment in the basin contributes its design intensity over the area that drains to it,
limited by its trunk's and its outlet's capacity (an outfall, or a pumping station when the outlet
lies below the estuary's level). Combined sewers carry rain too, and when a storm's
flow exceeds their capacity they overflow at the outfall untreated: a **combined sewer
overflow**, booked as a load on the receiving water. The hazard system reads drainage capacity
when a storm fires.

### What inadequate service does

Each consequence goes through the system that owns it:

| Consequence        | Mechanism                                                                                                                                                                                                                                                                             | Owner                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Health             | residents of buildings with overflowing on-site sanitation, residents drinking untreated supply or well water above a nitrate threshold, and residents reached by sewage-laden floodwater carry an exposure that becomes episodes of waterborne illness at documented incidence rates | ADR-035's health model     |
| Habitability       | households weigh a home's sanitation service, overflow and flood history as attributes with a willingness to pay per household profile                                                                                                                                                | the household choice model |
| Rents              | the same willingness to pay enters the land market's appraisal                                                                                                                                                                                                                        | ADR-015's land market      |
| Building operation | a **building code**, a scenario regulation, sets the density above which a building must be sewered to operate; where it applies, an unsewered building's efficiency is capped by its sanitation service, with the cause `no-sewer`                                                   | `indicators.ts`            |
| Provider costs     | treatment draws electricity and chemicals per m³, more as the raw load rises; upkeep scales with pipe length                                                                                                                                                                          | `utilities`, the economy   |
| Raw water          | an estuary or river intake downstream of outfalls draws dirtier water, which costs its treatment more                                                                                                                                                                                 | `utilities`                |

The building code is policy data, not a rule of the engine: a policy under
[ADR-030](./ADR-030-policies-and-laws-as-data.md), enacted by whoever holds `regulation` over the
territory, that may require sewers above a density, everywhere, or nowhere, so experiments may
compare them.

### Water treatment for supply

The same `treatment` capability on a **water treatment** plant makes raw water potable. Supply
from an intake or well that no water treatment plant on the component covers is **untreated
supply**: it still meets demand, and its consumers carry a waterborne exposure for the health
model.

### Default Buenos Aires values (illustrative, to calibrate)

| Constant                      | Value                                        | Reason                                             |
| ----------------------------- | -------------------------------------------- | -------------------------------------------------- |
| Return share, homes           | 0.8                                          | most delivered water returns as wastewater         |
| Domestic loads                | 60 g BOD, 12 g N a person a day              | typical per-capita loads                           |
| Secondary treatment removal   | 90% BOD, 30% N                               | an activated-sludge plant                          |
| Treatment energy              | 0.4 kWh/m³ (secondary)                       | a typical secondary plant                          |
| Storm drain design, old / new | 2-year / 10-year storm                       | the city's historic and current drainage standards |
| `SEPTIC_MIN_DEPTH`            | 1.5 m                                        | an absorbing pit fails near the water table        |
| Building code                 | sewer required above 150 residents a hectare | a plausible density for cesspits to fail           |

In a new game every street lays a separate sewer and storm drain by default; a pre-developed
scenario may lay combined sewers in its old core, as Buenos Aires' historic centre has.

### Saves

One save version adds the `sewer` and `drain` networks, empty in a migrated save, and the
outfall, lift station, treatment plant and water treatment types to the catalog. Because a migrated city has no sewers, the
building code would idle every dense building at once, so the migration sets the code to
"nowhere" in a migrated save's config; the player opts into it. Sanitation service is derived.

### Performance

Sanitation solves only dirty components, as ADR-023 does for water: a component whose topology,
treatment or connected demand changed. A building's sewered flag and its basin are cached and
refreshed only when a segment along its edge changes. Drainage capacity per basin is a sum kept
when segments are laid, removed or fail.

### The renderer

- A **sanitation overlay** in ADR-023's utilities view: sewers and drains in their own colours,
  width by design, buildings coloured sewered, on-site or overflowing, lift stations, treatment plants and outfalls with their load and spare capacity.
- A **drainage overlay**: basins coloured by design storm, with drains on their road tiles.
- **Shortfall causes** (`no-outfall`, `treatment-full`, `no-sewer`, `septic-overflow`) in the
  inspector, through civitas-tests' diagnostics.

## Consequences

### Positive

- **Sanitation has real stakes**: density without sewers sickens people and empties homes, the
  aquifer's nitrate rises under cesspits, and outfalls dirty the water the city drinks.
- **Storm and sewer interact**: combined sewers overflow in storms, and drains decide floods.
- **Policy is data**: the building code and treatment levels are choices, not assumptions.

### Negative

- **Two more networks** to save and solve, though streets lay them by default so the player
  need not place pipes.
- **Depends on ADR-023's kernel**, so sanitation is wired after ADR-023's first steps.
- **Effects wait for their owners**, like pollution's.

### Neutral

- **Migrated saves opt into the building code**, so old cities keep working.

## Implementation Plan

Each step is one `feat(civitas)` commit, spec first.

1. **Sanitation solve.** New `sanitation.ts`: a pure solve over a component (generated,
   collected, lifted, treated, untreated, on-site absorbed and overflowing), tests on mass
   balance (generated equals treated plus untreated plus absorbed plus overflow), on gravity
   needing a lift station uphill, and on septic failure near the water table. _New file; can
   start now._
2. **Sewer and drain designs.** Designs in the catalog, `build-pipe` accepting them, the
   `street-sewers` policies read by `build-road`, and lift stations. No save version: ADR-023
   step 1 adds the empty networks. _After ADR-023 steps 1–2 (civitas-transport)._
3. **Sanitation in utilities.** Treatment plants and outfalls, sanitation service, treatment
   energy, outfall loads; the economy billing sewer charges. _After integer money (billing) and
   civitas-tests' meter ownership change (utilities owns consumption by period)._
4. **Drainage capacity per basin.** Read by ADR-038's storms. _After ADR-038 step 2._
5. **On-site sanitation into the aquifer.** _After ADR-036 step 4._
6. **Building code and causes**: the efficiency cap and the shortfall causes through
   diagnostics. _After diagnostics._
7. **Health and habitability channels**, with their owners, as in ADR-039 step 6.
8. **Renderer**: sanitation and drainage overlays and causes, for civitas-ui.

## Alternatives Considered

### Sanitation as coverage from treatment plants' radius

- **For**: no pipes to place.
- **Against**: the cosmetic coverage layer §12 rules out; no capacity on the collection side and
  no overflow.

### Sanitation implicit with water

Every building with water service is sewered.

- **For**: no new layer or tool.
- **Against**: on-site sanitation, combined sewers and the choice of where to extend the network
  disappear; so do cesspits leaching into the aquifer.

### A `pipes` tile layer on road tiles

One byte per road tile: none, storm drain, sanitary sewer, both, combined.

- **For**: no dependency on ADR-023; one sparse layer, cheap to save (allocated only where
  streets have pipes).
- **Against**: pipes stay tied to streets, so a trunk sewer to a plant outside town needs a road;
  no gravity direction, capacity per segment or failure of a single pipe. Useful as an interim
  if sanitation lands before the kernel.

**Recommendation**: sewers and drains as two gravity networks on ADR-023's kernel, laid with
streets by default, with on-site sanitation through soil and aquifer, drainage capacity per
basin, and a building code as policy data.

## References

- `apps/civitas/docs/design/national-infrastructure.md` §12.
- [ADR-005](./ADR-005-utilities-along-road-components.md): utilities along road components.
- [ADR-023](./ADR-023-utility-networks-of-their-own.md): the utility kernel sewers and drains use.
- [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md): treatment levels as
  technologies.
- [ADR-019](./ADR-019-roads-as-a-segment-graph.md): the segment kernel.
- [ADR-030](./ADR-030-policies-and-laws-as-data.md): the building code as a policy.
- [ADR-035](./ADR-035-healthcare-demand-capacity-and-claims.md): the health model.
- [ADR-036](./ADR-036-seasonal-climate-and-water-sources.md),
  [ADR-037](./ADR-037-soil-layer-and-finite-resource-deposits.md),
  [ADR-038](./ADR-038-floods-and-hazards-as-seeded-events.md),
  [ADR-039](./ADR-039-emissions-spread-as-derived-fields.md).

## Notes

Waste collection, sorting and disposal, also in §12, are left for a later record: they share the
service-with-capacity shape but need a materials and logistics model.

The user accepted the recommendations (2026-12-20): sewers and drains are gravity networks on
ADR-023's kernel, wired once that kernel lands, with no interim layer. The building code
is a per-game setting:

- **Sewer requirement**: above 150 residents a hectare (default for new games), everywhere, or
  nowhere (the value a migrated save gets).
