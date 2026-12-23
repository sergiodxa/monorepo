# ADR-035: Healthcare as Demand, Capacity and Claims

## Status

**Accepted** - 2026-12-20

## Background

Today a clinic is a government-placed building serving 600 people, scaled by its utility
service, and the census weighs residents by age into a healthcare demand compared against that
capacity. The figure feeds `stats.healthcare` and nothing else: care has no price, no payer and
no consequence, which breaks the principle that "hospitals provide healthcare capacity, not
happiness bonuses".

The user's specification, `docs/design/healthcare-system.md`, describes the system: demand from
the population by age, six provider levels with referrals, composable hospitals under one
provider, a workforce by qualification with teaching hospitals producing it, universal
public insurance with private insurance as primary payer, recoverable advances, and subsidies
for underserved areas. Its preferred configuration (private providers, public insurer) is one
setting to compare against others.

This record designs healthcare on the provider entity, qualifications and access allocation
of [ADR-033](./ADR-033-providers-across-buildings-and-qualified-workforce.md).

## Context

- **Demand** today is a weighted head count, with no kinds of care.
- **Population** is age cohorts; ADR-033 adds qualifications, and
  [ADR-034](./ADR-034-education-cohorts-providers-and-skills.md) single years through 24.
- **Mortality** is a fixed rate per band.
- **Money** moves only through `world.transfer`; balances other than unbounded accounts stay
  at or above zero; amounts are integer centavos.
- **The spec's first implementation** is "basic population-driven healthcare demand, facility
  capacities, accessibility, provider operating costs, and simple public coverage"; claims,
  private priority, advances, modules, medical education and workforce come incrementally.

## Decision

### Demand is care episodes by kind and age

```ts
type CareService =
	| "consultation"
	| "diagnostic"
	| "medicine"
	| "procedure"
	| "bed-day"
	| "surgery"
	| "intensive-care"
	| "emergency"
	| "maternity"
	| "rehabilitation";
```

- A data table `CARE_NEED[service][band]` gives episodes per resident per year.
- **Prenatal and maternity care** come from expected births (fertility by band), so coverage
  begins before birth at cohort level.
- **Urgency** is a property of the service: `emergency`, `intensive-care`, `maternity` and part
  of `surgery` are time-sensitive and never wait on billing.
- Each month the `healthcare` system turns cohorts into episodes per mobility zone by
  `stochasticRound` from its own stream.

### Provider levels are data; capabilities decide what is treated

Modules are building types with healthcare capabilities in physical units:

| Capability        | Unit                                   |
| ----------------- | -------------------------------------- |
| `consultingRooms` | consultations a month at full staffing |
| `beds`            | staffed bed-days a month               |
| `theatres`        | operations a month                     |
| `emergencyBays`   | emergency episodes a month             |
| `imaging`, `lab`  | diagnostics a month                    |
| `icuBeds`         | intensive-care days a month            |
| `teachingRooms`   | trainee places (see workforce)         |

Each module also lists the staff it needs per unit by qualification (nurses per bed, a
physician per consulting room, technicians per scanner) and the modules it depends on (surgery
needs a laboratory and beds for recovery).

```ts
interface ProviderLevel {
	level: 1 | 2 | 3 | 4 | 5 | 6;
	name: string; // "independent practice" … "major medical complex"
	/** The services a provider must offer to be labelled this level. */
	requires: ReadonlyArray<CareService>;
}
```

- **The level is a label derived from capabilities**: a provider is the highest level whose
  required services it offers. It never decides what is treated; capabilities do.
- **A provider's capacity per service** is the minimum of its modules' rooms, its filled
  staff positions for those modules, its dependencies' capacity, and each building's
  efficiency. A ward without nurses, a theatre without a laboratory, or a hospital without
  power treats less, and the binding constraint is the cause.

### Health posts and modules as built

Care comes in six kinds, each in its own unit, and each building type gives one:

| Building (en / es)                      | Size | Gives a month           | Serves about | Staff | Build     | Upkeep | Supplies at full load | Needs on its campus     |
| --------------------------------------- | ---- | ----------------------- | ------------ | ----- | --------- | ------ | --------------------- | ----------------------- |
| Health post / Salita (`clinic`)         | 3×3  | 600 primary visits      | 1,500        | 6     | 70,000    | 800    | 2,500                 | —                       |
| Health centre / Centro de salud         | 3×3  | 4,000 primary visits    | 10,000       | 30    | 400,000   | 3,000  | 37,000                | —                       |
| Emergency department / Guardia          | 3×3  | 1,000 emergencies       | 34,000       | 38    | 600,000   | 3,000  | 18,000                | —                       |
| Imaging and laboratory                  | 3×3  | 6,000 diagnostics       | 38,000       | 22    | 900,000   | 4,000  | 16,000                | —                       |
| Hospital ward / Sala de internación     | 4×4  | 1,040 bed-days          | 16,000       | 76    | 1,200,000 | 6,000  | 6,000                 | an emergency department |
| Operating theatres / Quirófanos         | 3×3  | 200 operations          | 36,000       | 24    | 1,500,000 | 6,000  | 73,000                | a ward and diagnostics  |
| Intensive care unit / Terapia intensiva | 3×3  | 210 intensive-care days | 70,000       | 34    | 1,200,000 | 5,000  | 32,000                | a ward                  |

A new health building joins the provider of any health building of the same owner within three
tiles, so modules built side by side form one campus; a module whose dependency is missing on its
provider stands idle and says so. A health post grows into a health centre on its site with
`upgrade-building`, paying the difference in construction cost. Fully served, 100,000 residents
need about 1,040 health staff and 3.1 million a month, and building the modules costs about 22
million. Hospital, general hospital and regional hospital are labels the player reads from the
modules a campus holds; they decide nothing.

- **Staff and supplies follow the care given.** A health building opens positions for the share
  of its capacity in use, never below 40%, and spends supplies in proportion to the care it gave.
  Clinical pay above the base wage is 0.48 of the base wage per worker: four in five posts are
  clinical, at about 1.6 times the base wage (physicians 2.5, specialists 3.2, nurses 1.4).
- **The province takes in what a small city lacks.** Hospital care the city cannot give goes to
  other towns, up to the need of 20,000 residents; past that a city's own modules decide. Care
  given elsewhere counts at half towards access to care, and an urgent episode transferred
  carries a quarter of the untreated fatality. The first month residents travel for a bed is
  recorded as `stats.healthcare.firstBedReferral`, so the advisors can mark the step from health
  centre to hospital.
- **Public care is free at the point of use** under `health-charges/free`, the rule with nothing in
  force, as in Argentina. `health-charges/copay` charges a share of the regulated fee (20% by
  default) and `health-charges/full-fee` the whole of it; the uninsured forgo half the non-urgent
  care in proportion to the share charged. Private providers always bill.
- **Saves** from version 39 take the core pack's health types, so a clinic stands on as a health
  post giving the same 600 primary visits for less.

Sources for the figures: Argentina's Ministry of Health primary-care network (CAPS) for the health
post's scale, and the OECD's _Health at a Glance_ for staff per bed and per 1,000 residents.

### Composable hospitals

A hospital is an ADR-033 provider; a provider grows it with `expand-provider`, adding a
ward, theatre or imaging building on its road component. Its history, catchment, licence and
contracts stay with the provider. Shared modules serve every member building, so one
laboratory can be the bottleneck of a whole campus.

### Access and referrals

- **Primary episodes** (consultation, diagnostic, medicine) go to reachable providers by
  ADR-033's allocation, ordered by travel time, then by waiting time and price.
- **Referral**: an episode a provider cannot treat (no capability) is referred to the
  nearest reachable provider that offers it, across municipal boundaries; the referral
  carries the travel time from the patient's zone. Emergency episodes go to the nearest
  emergency capability within the policy's maximum travel time.
- **Waiting lists** are a stock per provider and service: elective demand above capacity
  waits and is served first next month; waiting time is the list over monthly throughput.
- **Unmet care** is an episode with no reachable capability, or an urgent episode with no
  capacity in time; it is booked by service, band and cause.

### Consequences of care are mechanisms

- **Untreated urgent episodes raise mortality**: each carries a configurable excess case
  fatality, applied by demographics to the band the next month, published by healthcare as
  `untreatedByBand`. Treated care lowers nothing below the base rate; untreated care adds to it.
- **Access is a cost of living**: migration reads served over needed care (ADR-033's service
  access).
- **Untreated illness costs workdays**: `stats.healthcare.workdaysLost` is the share of
  workers' days lost to primary and hospital care given neither in the city nor elsewhere, up to
  1.5% for primary and 2.5% for beds with none given. It is an estimate on Latin American
  absenteeism of 3–4% of workdays, about half of it illness a clinic or ward would have cut
  short; household incomes read it, so a city without clinics earns less.
- **Exposure costs workdays, treated or not**: each primary visit that dirt, dirty air or
  sewage adds above what residents' ages call for costs a household's worker 3 of the month's
  21 workdays, the sick adult or the parent home with a sick child. A city whose children all
  live among uncollected waste loses about 0.7% of workdays on top of any care left untreated.
- Nothing else reads healthcare: no happiness or land value bonus.

### Dirty air and noise add care need

With the game setting `exposureCare: "counted"`, the Realistic, Relaxed and Sandbox default,
long exposure raises what residents need:

- **Each home is read where it stands.** Its residents breathe and hear its footprint's 40 m
  cell (ADR-039). What lies above the regional background becomes extra risk, from WHO figures:
  8% per 10 µg/m³ of PM2.5 and 2% per 10 µg/m³ of NO₂, half of NOx near its sources (WHO air
  quality guidelines, 2021), and 8%
  per 10 dB(A) above 53 dB (WHO environmental noise guidelines, 2018). Homes are weighted by
  their residents, and the sum is capped at 50%.
- **The burden follows exposure over years.** Each month the saved burden,
  `stats.healthcare.exposure`, closes 1/24 of its gap to what today's air and noise would settle
  at. A new factory raises care need over years, and cleaner air takes as long to show.
- **Sources stay in the record.** Each risk is split among traffic, industry (power plants
  included) and other sources by their share of what lies above the background. The burden's
  parts add up to it. The environment advisor warns from 5% and calls it severe from 15%, naming the
  largest source (industry, traffic or other) and what helps: distance from homes first, cleaner
  power, then trees, which catch some dust but no fumes or noise.
- **Emergencies, beds and intensive care take the burden whole, visits and tests half, and
  operations none.** The extra need is ordinary need: it is treated, referred or left unmet like
  any other, and untreated urgent care adds deaths as above.
- **Health only.** Exposure reaches migration through what households already weigh, rents
  (ADR-015) and care access. Nothing in migration reads it directly, so it is counted once.

Saves from version 44 and earlier keep `ignored`, and their care need is unchanged.

### Workforce and teaching hospitals

- Qualifications from ADR-033: `physician`, `specialist`, `nurse`, `medical-technician`,
  `pharmacist`, `paramedic`, `allied-health`; general support staff need none.
- **Teaching hospitals** are providers with `teachingRooms`. Their trainee places are the
  minimum of teaching rooms and supervising capacity: each supervising physician spends
  `TEACHING_TIME_SHARE` of their time teaching, which leaves that share of their consulting
  capacity unused, so a large hospital cannot train without treating less.
- **Trainees are a cohort table per provider**, by programme stage (fundamentals,
  simulation, rotations, internship, residency), advancing yearly with configurable completion
  and failure rates. Entry requires a secondary qualification (`secondary-biology` or general
  secondary, by policy) and draws from the 18–24 bands.
- **Licensing** is a national exam at the end of internship: passing issues an
  `award-qualification` request for `physician`; residency then awards `specialist`. Nursing
  and technician programmes use the same table with shorter stages.
- **Trainees treat no one independently**; their supervised contribution is a configurable
  share, zero by default.
- **Today** physicians train at a faculty of medicine (ADR-034): six years, seats only while a
  hospital ward operates and three per resident physician. Specialists train in a four-year
  residency on the wards: one place per eight beds, two residents per resident specialist but
  never under a quarter of the places, which the region's specialists supervise so a city with no
  specialists trains its first ones (every place when any staff is allowed), and half the physicians aged 15–44 not yet in one start each
  year as places free. Each resident takes a twentieth of a specialist's time
  (`TEACHING_TIME_SHARE` 0.1 per supervisor of two), which the city's clinical staff loses for
  its own supervisors.
  `stats.higherEducation.residency` counts places, residents, entrants, the specialists working
  and those surgery and intensive care need, a quarter of their posts.

### Claims and payers

Every treated episode becomes a claim, aggregated per provider, service and payer group per
month, never per patient:

1. **Allowed charge**: the provider's price for the service, capped by regulation if the
   policy sets one.
2. **Private plan first** for the privately insured share of the band (preferred
   coordination): pays up to its plan limit.
3. **Public plan** pays the eligible remainder up to its benefit limit for the service.
4. **Balance**: what remains is owed by the household group.
5. **Never above the charge**: the sum of payments equals the allowed charge exactly, by
   construction.

The coordination rule is policy data: `private-primary` (preferred), `public-primary`,
`public-only` (no private plans) and `private-only` (no public plan, for comparison).

| Flow                 | From → to                        | Reason                   |
| -------------------- | -------------------------------- | ------------------------ |
| private plan payment | private insurers → provider      | `private-health-benefit` |
| public plan payment  | insuring government → provider   | `public-health-benefit`  |
| balance paid now     | households → provider            | `patient-payment`        |
| balance advanced     | insuring government → provider   | `health-advance`         |
| instalment           | households → insuring government | `advance-repayment`      |
| premiums             | households → private insurers    | `health-premium`         |
| availability payment | government → provider            | `availability-payment`   |

- **Private insurers** are one aggregate bounded account at first, `private-insurers`, whose
  premiums and claims must balance over time; the insured share per band is scenario data
  until a household choice model sets it.
- **The insuring government** is the policy's payer: by default the government holding the
  `healthcare` power over the patient's home territory.

### Recoverable advances are receivables

- When a household group cannot pay a balance from what the policy deems affordable this month,
  the state pays the provider in full (`health-advance`), and books a **receivable**:
  `healthcare.receivables[government] = { principal, repaid, writtenOff }`. It is a claim on
  households, not an account balance, so money conservation still counts only accounts.
- **Instalments**: monthly, households repay up to `ADVANCE_AFFORDABLE_SHARE` of their
  disposable income, at the policy's interest rate (zero by default); what remains after
  `ADVANCE_WRITE_OFF_MONTHS` is written off and reported as a public cost.
- **Urgent care is never conditioned** on a balance: billing happens after treatment.
- The ordinary benefit and the advance are separate transfers and separate lines on the page.

### Subsidies for underserved areas

`offer-health-contract` (a government with `healthcare` or `public-spending`) offers an
**availability payment** for a named service and capacity in a named area, for a term. The
payment is pro-rata to the staffed capacity the provider actually kept open each month, so
it buys availability, not profit. A construction contribution is a one-off
`health-construction-grant`. Private operators include contracts in their opening appraisal.

### Providers open, expand and close on their finances

As in education: a private operator appraises zones and referral gaps monthly (expected claims
by payer, less wages, upkeep, utilities, ground rent and supplies), opens with
`found-provider`, expands with `expand-provider` when waiting lists persist and staff
exist, and closes after `CLOSURE_GRACE_MONTHS` of losses. Under `state-providers` the
government operates and covers the gap.

### Commands and policies as data

Every lever is a policy in the policies-as-data catalog, enacted by a government holding the
`healthcare` power, and read with `policyFor` for the patient's or provider's territory:

| Key                   | Policies (preferred first)                                         | Parameters                                                  |
| --------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------- |
| `health-provision`    | `private-providers`, `state-providers`, `mixed`                    | licensing rules, regulated price caps                       |
| `health-coverage`     | `universal-public-insurance`, `none`                               | benefit limit per service, eligibility of non-residents     |
| `health-coordination` | `private-primary`, `public-primary`, `public-only`, `private-only` | none beyond the order                                       |
| `health-advances`     | `recoverable-advances`, `none`                                     | affordable share, interest, write-off months                |
| `health-access`       | `standard`                                                         | emergency travel limit, referral rules                      |
| `health-training`     | `teaching-hospitals`                                               | entry qualification, stage lengths, supervised contribution |

Model coefficients that are not policy (care needs, excess case fatality) are named constants
in the engine's parameter set, documented in the simulation rules.

### Systems and ownership

- **`healthcare`**, a new monthly system after the census: episodes, allocation, referrals,
  waiting lists, claims, advances, instalments, appraisal; it owns waiting lists, trainee
  tables, receivables, contracts and `stats.healthcare`, and publishes `untreatedByBand`.
- **Demographics** reads `untreatedByBand` for excess mortality; **migration** reads service
  access; the **census** fills staff positions.
- **`training-year-ends`**, a yearly scheduled event, advances trainees and requests awards.

### Performance

Episodes are computed per zone and service, not per resident; allocation is per zone and
provider once a month; claims aggregate per provider, service and payer.

### Renderer and inspector

- **Inspector, on a health building**: its provider and derived level, capacity by service
  with the binding constraint, treated, referred out and waiting, staff filled and required by
  qualification, trainees by stage, income by payer, costs, contracts.
- **Healthcare panel**: needed, treated, referred and unmet care by service and cause; waiting
  months; spending by flow (public benefits, advances, subsidies, private payments, household
  payments); receivables outstanding, repaid and written off; workforce against positions.
- **Overlay**: travel time to the nearest capacity for a chosen service, and unmet care by zone.

### Save migration

With ADR-033's version: each clinic becomes a public provider with consulting rooms derived
from its 600-person capacity; no health policy is enacted, so every key reads its catalog
default; receivables, waiting lists and trainees start empty.

## Consequences

### Positive

- **Care is capacity with a cause**: unmet care names the missing staff, module, capability or
  travel time.
- **The preferred insurance model is comparable**: coordination rules, benefit limits and
  advances are data, and every payment is a ledger line.
- **Hospitals grow by modules** and keep their identity.
- **The workforce has a pipeline**: biology tracks feed medical training, which feeds
  physicians a decade later.

### Negative

- **Many coefficients**: needs, case fatality, completion rates. They are documented and
  configurable, and outcomes are experimental.
- **Mortality becomes endogenous**, so long runs change with health capacity; the population
  conservation test must count excess deaths as deaths.

### Neutral

- **Household finance** is one aggregate account until households are split by income group;
  affordability then becomes per group.

## Implementation Plan

Each step is one `feat(civitas)` commit, test first. The first two make the smallest playable
slice.

1. **Demand by age and service.** `CARE_NEED`, episodes per zone; a test that an ageing city
   needs more care for the same population. _Pure; can start now._
2. **Clinic capacity with staff** (playable slice). After ADR-033 steps 1–4: consulting rooms,
   physician and nurse positions, treated and unmet care with causes; a test that a clinic with
   no nurses in the city treats nobody and reports `no-staff:nurse`.
3. **Access and referrals.** ADR-033 step 5, emergency travel limit, waiting lists.
4. **Provider finances and simple public coverage.** Public benefit per service, provider
   accounts, opening and closing; money conservation across a closure. _After integer money._
5. **Modules and derived levels.** Ward, theatre, emergency, imaging and laboratory types with
   dependencies; composable providers. Done with the health post and `upgrade-building`, free
   public care and its charges, and referral to the province.
6. **Consequences.** Excess mortality from untreated urgent care, service access for
   migration. _Collides with civitas-tests' demographics and migration: after both._
7. **Claims coordination and private insurance.**
8. **Recoverable advances and receivables.**
9. **Availability contracts and construction grants.**
10. **Teaching hospitals and the medical workforce pipeline**, after ADR-034's tracks.
11. **Documentation** for civitas-docs; panels and overlays for civitas-ui.
12. **Care need from dirty air and noise** (done). The `exposureCare` setting, the saved burden
    by source, and the Why? panel's line. Saves from version 44 keep `ignored`.

## Alternatives Considered

### Weighted head count against flat capacity

Today's model, read by migration and mortality.

- **For**: smallest change.
- **Against**: no kinds of care, no staff, no referral, no payer; a hospital is a bigger clinic.

### Influence radius

Each facility serves everyone within a distance.

- **For**: simple to draw.
- **Against**: the spec rejects it: capacity and travel decide access, and a full hospital
  next door serves no one more.

### Per-patient claims

- **For**: exact billing.
- **Against**: cohort scale is a principle; aggregated claims preserve every accounting
  identity.

**Recommendation**: episodes by service and age; capabilities and staff deciding capacity;
levels as derived labels; claims aggregated by payer with private-primary coordination,
advances as receivables, and availability contracts as the scenario's default policy, with
public provision and the other coordination rules selectable as data.

## References

- `apps/civitas/docs/design/healthcare-system.md`.
- [ADR-033](./ADR-033-providers-across-buildings-and-qualified-workforce.md): providers,
  qualifications, access.
- [ADR-034](./ADR-034-education-cohorts-providers-and-skills.md): biology tracks and the
  single-year ages trainees enter from.
- [ADR-010](./ADR-010-integer-money-in-centavos.md): every payment is integer centavos.
- World Health Organization, _WHO global air quality guidelines_ (2021): long-term PM2.5 and
  NO₂ concentration–response functions.
- World Health Organization Regional Office for Europe, _Environmental Noise Guidelines for the
  European Region_ (2018): road traffic noise and ischaemic heart disease.

## Notes

Collisions: steps 4–8 add transfers after integer money lands; step 6 changes demographics and
migration on civitas-tests' queue; diagnostics emit through civitas-tests' format; access waits
on the mobility record's travel times and ambulances; hospitals' backup power belongs to the
reliability record; modules may require technologies (ADR-016); campuses lease parcels
(ADR-015); how the paying government is funded depends on the fiscal federalism record (ADR-031).

The user answered the open questions on 2026-12-20 with every recommendation: the preferred
models from the start in Buenos Aires, the player governing provision through policy and
contracts, the government holding the power paying, skills reaching the economy through jobs
and wages, untreated urgent care adding deaths, and interest-free advances capped at 10% of
disposable income and written off after ten years. They are recorded in
[ADR-033's settled defaults](./ADR-033-providers-across-buildings-and-qualified-workforce.md#settled-defaults).
