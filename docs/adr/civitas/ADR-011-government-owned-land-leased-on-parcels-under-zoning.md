# ADR-011: Government-Owned Land, Leased on Parcels Under Zoning

## Status

**Accepted** - 2026-12-20

## Background

The simulation principles ask for land ownership separate from zoning, jurisdiction,
buildings and development rights. Today the zoning layer is the whole land model: there are no
parcels, owners, prices or leases. The user chose how land tenure works.

## Context

Two questions had to be settled: whether parcels replace zoning or sit beside it, and who owns
a building and its land once a developer finishes it, and so who receives the rent.

## Decision

- **Parcels and zoning work together.** A parcel is an owned or leased plot; zoning is a rule
  over it that limits what may be built. A holder decides what to build within what the zone
  allows.
- **The government owns the land**, in the manner of Singapore's leasehold system. Households,
  businesses and developers buy or rent the right to use a parcel, or a dwelling on it, for a
  limited number of years. When the term ends, the right returns to the government.
- Lease terms, prices and renewal rules are scenario data, so other tenure systems (freehold,
  mixed) stay configurable for comparison.

## Consequences

### Positive

- **Land becomes a real market**: lease prices respond to demand, access and regulation.
- **The government earns from land** through lease sales and rents, a revenue source beside
  taxes.
- **Policy neutrality holds**: freehold and other systems remain scenario options.

### Negative

- **New entities and flows**: parcels, leases, their terms and expiries, and the accounts that
  pay and receive.
- **A save migration**: existing buildings need parcels and holders.

### Neutral

- **Rent's recipient changes**: households renting today pay the businesses account; under
  leasehold, the land component flows to the government.

## Alternatives Considered

- **Parcels replacing zoning**: ownership alone, with regulation elsewhere.
- **Freehold land owned by developers or households**: the common market model; kept as a
  scenario option.

## Notes

Lease length, renewal and resale rules remain to be specified when parcels are implemented.
