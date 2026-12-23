# ADR-065: Street Litter

## Status

**Accepted** - 2026-12-23

## Context

Waste collection ([ADR-057](./ADR-057-waste-collection-and-disposal.md)) covers rubbish from
homes and businesses. Streets also get dirty from what people drop where they walk. The user
wants that as a choice of its own: a small town sweeps, and a big city can also teach its
residents to drop less. Litter should feed on itself, always be recoverable, and weigh less than
uncollected waste.

## Decision

- **Where it comes from.** Foot traffic in each district: its residents, half its workers, and
  twice the daily riders boarding at its bus stops. A district's litter settles towards how
  crowded it is, so a thin suburb barely shows any even unswept. A resident's class never adds
  litter.
- **What clears it.** Sweeping clears a share of what is dropped: none 0, basic ½, standard 1,
  intensive 1.4, against 1 dropped by an untaught city. Bins change how much is dropped: few
  1.3, enough 1, many 0.85. Litter already on the street draws up to half again as much, and
  each month the street moves 40% of the way to where it is heading, so sweeping more brings it
  back within months.
- **Habit.** How much a resident drops falls up to 60% as the habit rises and grows up to 60% as
  it wears down. It moves halfway to its target in 5 years rising and 8 years falling. Without a
  campaign the target is one half. With the clean-streets campaign it rises towards 0.85 in
  proportion to the children enrolled in a staffed school. Living among litter lowers the target
  by up to 0.3.
- **Money.** The city's urban-services government pays for everything. Sweepers cost a basic wage
  plus a fifth for equipment, one for every 1,500 people walking the city, scaled by
  the sweeping level. Bins cost 400 each, about one per 150 people walking, and are replaced
  every ten years. The campaign costs 4 per resident a year. The report gives the month when
  the campaign will have saved, in total, more sweeping than it cost. At a million residents
  that is about seven years; in a town it never comes.
- **Effects.** Land value takes litter as a third of the dirt uncollected waste would leave,
  and a district counts whichever of the two is worse. Approval judges the litter above any
  uncollected waste, against clean streets, at a fifth of the streets' share. That caps the
  loss at a few points in a large city.
- **Levels.** The city sets them by decree; a new town starts with basic sweeping and enough
  bins. A district follows the city until the player gives it its own sweeping or bins, above or
  below, with `set-litter-level`. That takes effect at once, with no vote, because the player
  pays for it and spreads it across districts as they choose. Residents of a district left below
  the rest notice its litter, within litter's small share of approval. The report gives every
  district its crews and bins against what it needs, the levels it gets, and what each level
  would cost it. `sweepingCoverage(world, district)` is where a settlement the city does not
  serve will read 0.
- **Advisor.** When a district reaches 15% litter, the planning advisor names its busiest
  street, with the cause: sweeping short of what is dropped, too few bins, a worn habit, or
  crowds dropping more than the crews clear.
- **Setting.** `streetLitter: "simulated" | "off"`. New games simulate litter; saves from before
  version 74 play without it.

## Consequences

- Keeping poor districts clean is the player's choice, priced district by district.
- A town of a few thousand pays a few thousand a month for basic sweeping and barely notices
  litter.
- A big city chooses between sweeping more for ever and paying for a campaign that cuts sweeping
  after years. The campaign needs staffed schools to work.
- Neglect costs a little land value and approval, always less than uncollected waste, and
  recovers within months of sweeping again.
