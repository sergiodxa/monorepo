# ADR-046: Zone Densities Cap Building Heights

## Status

**Accepted** - 2026-12-22

## Background

A zone today only says what kind of building may stand on it: homes, shops, industry or mixed
use. Every residential zone may get a house or an apartment block, and nothing taller exists.
The player wants to plan for different building heights: quiet streets of houses, mid-rise
avenues, and a centre of towers that a growing city earns. The user confirmed the design on
2026-12-22.

## Context

- **Zoning is one byte per tile** in the `zoning` layer, written by the `zone` command, and
  zoning plats unleased lots ([ADR-015](./ADR-015-parcels-leases-and-a-land-market.md)).
- **Development** picks a building type at random among those its zone allows and the demand can
  fill, finds every footprint for it beside the regional road, and starts one at random. Its
  placement search already takes nearly half of a tick.
- **Building types are content** in the core pack; packs may add or override them.
- **Foundations respond to soil**: a type's `site.load` in kPa, against the weakest soil under
  the footprint, adds the soil's piling cost per m² when the soil bears less.
- `docs/design/architecture-and-buildings.md` asks for mixed heights within a block and gradual,
  lot-by-lot redevelopment.

## Decision

### Density tiers are an ordered list in the content pack

A pack defines `densities`, an ordered list of tiers. Each tier has an id, the most floors a
building on it may have (`null` for no limit), the zones it applies to, and the rent premium a
site must command before a developer builds on it, the stand-in for land value. The core pack's
tiers are:

| Tier         | Floors   | Zones                                      |
| ------------ | -------- | ------------------------------------------ |
| `low`        | up to 3  | residential, commercial, industrial, mixed |
| `medium`     | up to 8  | residential, commercial, industrial, mixed |
| `high`       | up to 20 | residential, commercial, industrial, mixed |
| `skyscraper` | above 20 | residential, commercial, mixed             |

Another tier is one more entry in the list; the engine reads the list and assumes nothing about
its length. A later pack that defines `densities` replaces the whole list.

### Density is a ceiling, kept per tile

A new saved layer, `density`, holds each zoned tile's tier as its index in the list. A building
type states its `floors`. A developer may raise a type on a footprint only when every tile's
tier allows its floors, so a block can mix heights and its tiers can differ tile by tile.

Within that ceiling, what goes up still depends on demand (a tall type answers more of it), land
value (the tier's rent premium), the lot (a taller type needs a larger footprint), the ground
(soil and foundations), and the networks' spare electricity and water. When a tier allows
something taller than what was built, the month's development report says which of these stood
in the way, so Why? can name it.

### Soil limits height

Piles let a soil carry four times its bearing capacity. A type whose load exceeds that on the
weakest soil under the footprint cannot stand there. Loads grow with floors, so towers need firm
ground or a site with no weak soil under it, and every building that stands today still fits.

### Commands

- `zone` takes an optional `density` tier id. Without one, a tile takes its zone's default tier,
  the lowest tier that allows every type the zone allowed before densities.
- `set-density` changes the tier of the zoned tiles in an area and leaves the zone and its lots
  as they are.

Raising a tier lets owners redevelop over time: each day development may replace one standing
building with a taller type where the new tier allows it and the replacement pays off, one lot
at a time. Lowering a tier demolishes nothing. Standing buildings stay, and the cap applies to
what is built next.

### Saves

The upgrade adds the `density` layer, with every zoned tile at its zone's default tier, so an old
city keeps exactly the buildings it could get before.

## Consequences

- New taller building types join the core pack, with floors, capacity, cost, construction time,
  utility use and load that scale with height.
- A content pack must keep the tier list ordered from lowest to highest. The engine checks that
  floor limits rise and that every zone has at least one tier.
- The interface needs a density choice beside each zone, a `set-density` tool, and a map view of
  tiers. civitas-ui owns those.
- The development cost of checking tiers is measured before and after each step.
