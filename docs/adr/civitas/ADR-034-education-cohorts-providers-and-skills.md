# ADR-034: Education as Cohorts, Providers and Skills

## Status

**Accepted** - 2026-12-20

## Background

Today a school is a government-placed building with 300 seats, scaled by its utility service,
and the census counts everyone aged 5–14 plus 30% of 15–24 as students against those seats. The
figure feeds `stats.education` and nothing else, which breaks the principle that "schools
produce educated workers, not GDP bonuses".

The user's specification, `docs/design/education-system.md`, describes how education should
work: cohorts by stage, grade, score band and track; teachers as workers; national exams on a
1–100 scale; strict progression; private operators paid per student; merit scholarships;
strategic secondary tracks; and school transport. It records the user's preferred
configuration, which policy neutrality requires the engine to implement as one setting among
several and compare against alternatives.

This record designs the education system on the provider entity, qualifications and access
allocation of [ADR-033](./ADR-033-providers-across-buildings-and-qualified-workforce.md).

## Context

- **Population**: seven age bands, the 5–14 band ten years wide, so a grade has no cohort to
  draw from.
- **Labour**: one undifferentiated labour force; ADR-033 adds qualifications and job mixes.
- **Money**: every flow is a `world.transfer` with a reason, in integer centavos
  ([ADR-010](./ADR-010-integer-money-in-centavos.md)).
- **Systems**: fixed order, each at an interval; delayed outcomes are scheduled events.
- **The spec's first implementation** is "aggregate school demand by age group, school
  capacity, staffing, accessibility, and simple public funding"; exams, progression,
  scholarships, competition, specialisation and post-secondary come incrementally.

## Decision

### Single years of age through 24

`AGE_BANDS` gains single-year bands from 0 to 24 (25 bands), then keeps today's adult bands:
32 integers per territory instead of 7. Each band carries its mortality, fertility and
participation as data, today's values copied into the narrower bands, so the population's
totals stay as they are. A grade then has an exact cohort to enter from, and the age of majority
is a band edge whatever a scenario sets it to.

### Stages, grades and tracks are policy data

```ts
interface EducationStage {
	id: string; // "primary", "lower-secondary", "upper-secondary"
	entryAge: number;
	grades: number;
	/** The qualification a student holds after passing its final grade. */
	awards: string;
	/** Whether it offers tracks, each awarding its own qualification. */
	tracked: boolean;
}

interface Track {
	id: string; // "computing", "electrical", "construction", "biology", "humanities"…
	stage: string;
	awards: string; // "secondary-computing"
	/** Module capabilities a campus needs to seat it: labs, workshops. */
	needs: Partial<Record<"laboratory" | "computerLab" | "workshop", number>>;
	/** The teacher qualification that teaches it. */
	teacher: string;
}
```

The catalog holds the tracks; the policy decides which are funded.

### Enrollment is a cohort table per provider

```ts
interface Enrollment {
	/** Students by grade, then by score band; upper-secondary grades also by track. */
	grades: Record<string, number[][]>; // "primary-3" → [track][band]
	/** Students repeating the grade they are in, a subset of the counts above. */
	repeating: Record<string, number>;
	/** Students by scholarship tier, a subset of the counts above. */
	scholars: Record<string, number>;
}
```

- **One table per provider**: about 13 grades × up to 8 tracks × 5 bands, at most a few
  hundred integers per campus.
- **Students are residents**: the students of a grade are counted against the single-year ages
  that attend it (its nominal age plus repeaters a year older), and when people of school age
  leave the city or die, education withdraws the same share from the grades they attend, by
  reacting to the population ledger's removals by band.
- **Children who move in join their age's grade.** At each academic year's close, before exams,
  every grade gains the pupils of its age the roll does not hold yet, scored as a year of the
  city's instruction leaves them, so a city that grows by migration graduates its arrivals too.
- **Higher education moves on the next day.** The day after the exams, before census houses the
  city, students leave to study away, arrive from the region and graduate, so the homes they
  leave or take match the population that day.
- **Not enrolled** is the remainder of each school-age band, split by cause: no reachable
  school, no seat, or past compulsory age and not continuing.

### Seats come from rooms, teachers and access

A provider's seats for a stage and track are the minimum of:

- **rooms**: classrooms × class size from its buildings (a new `classrooms` capability;
  laboratories, computer labs and workshops limit their tracks);
- **teachers**: filled teacher positions × students per teacher, both from the policy;
- **utility service**: each building's efficiency.

Allocation each academic year uses ADR-033's access module: each zone's entering and continuing
students go to reachable providers by travel time, then by family preference (published
exam results, fees net of public funding), until seats fill. Continuing students keep their
school unless it closed or they move zones; the binding constraint becomes the shortfall cause.

### Teachers are a labour pool

`teacher` (general), and one teacher qualification per specialised track family, are ADR-033
qualifications. A school's buildings demand them as positions; the census fills them from the
city's qualified residents, competing with every other employer, at the qualification's wage.
Teachers come from the scenario's starting profile, from migrants, and later from tertiary
teacher-training programmes, the same provider model with a tertiary stage. Changing a
funded track creates demand for teachers no one has trained yet, which is the lag the spec
asks for.

### Progression, exams, repetition and graduation

Once a year, on the academic calendar's last month, the `academic-year-ends` event runs, per
provider and grade:

1. **Learning.** Each band moves up or down with probabilities from a configurable transition
   table, shifted by the instruction a student actually received: delivered hours relative to
   the curriculum's hours, from the teacher ratio, the share of teachers qualified for the
   track, attendance (from travel time) and the policy's school hours. More hours or strictness
   do not raise scores by themselves; the coefficients are documented and calibrated by
   experiments.
2. **Exams.** National exams in the grades the policy names score each student on 1–100.
   Score bands are cut at the policy's thresholds (pass 70, scholarship 90, excellence 95 in the
   preferred configuration), so each threshold is a band edge.
3. **Progression rule** (policy):
   - `strict`: a band records the student's lowest required subject; below pass goes to
     remediation;
   - `compensatory`: the average decides, modelled as the lowest subject plus a configured
     subject spread;
   - `automatic`: everyone promotes; the band still moves with learning.
4. **Remediation** recovers a configured share of those below pass; the rest repeat the grade
   (strict, compensatory) or leave school after compulsory age by a configured dropout rate.
5. **Graduation.** Passing a stage's final grade issues an `award-qualification` request:
   the student's age band moves from its previous qualification to the stage's or track's
   qualification. Graduates past compulsory age enter the labour force as part of their age
   band's participation.

Suspension, expulsion and transfer between schools are separate policy parameters, and none
removes a student of compulsory age from education altogether: an expelled student re-enters
allocation.

### Tracks feed skills, and skills reach the economy only through work

- A student entering upper secondary picks a track by the qualification's expected wage
  (its `wageFactor` × the share of its positions filled), the fee net of funding, the track's
  minimum band, and seats.
- Businesses demand qualifications through their job mixes (ADR-033). A firm that needs
  `secondary-electrical` workers opens only where they exist, and operates only as far as its
  positions fill. Graduates without matching demand take general work: the mismatch the spec
  asks the game to show.
- **Education changes nothing else**: no output, land value or migration bonus. Migration sees
  education only as access for families' children (ADR-033's service access).

### Providers, funding and finances

Each school is an ADR-033 provider with its own account. The policy decides funding:

| Rule                              | Transfer each month                                                                                                                                                     |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `per-student-payment` (preferred) | `education-payment`: funding government → provider, enrolled eligible students × amount by stage, track and region, counted once at the period's start                  |
| `block-grant`                     | `education-grant`: a fixed amount per provider by its seats, whatever it enrols                                                                                         |
| `state-schools`                   | the government is the operator and covers the gap between its costs and its income, `education-budget`                                                                  |
| `vouchers`                        | `education-voucher`: funding government → households, who pay `tuition` to the provider they choose; the spec prefers paying the school, so this is kept for comparison |
| fees on any rule                  | `tuition`: households → provider, for non-covered tracks and optional services                                                                                          |
| scholarships on any rule          | `scholarship-payment`: funding government → provider, the tier's increment per scholar                                                                                  |
| school transport                  | `school-transport`: funding government or households → the transport operator, per student carried                                                                      |

- **One payment per student-period**: the payment is computed from the enrollment table at the
  start of the month; a transfer between schools takes effect at the next period, so funding is
  never duplicated.
- **Private operators open and close on their finances.** Monthly, an operator appraises each
  zone with unmet demand: expected students × payment plus fees, less wages, upkeep, utilities
  and ground rent ([ADR-015](./ADR-015-parcels-leases-and-a-land-market.md)), and opens a campus
  through `found-provider` when the return clears its hurdle and the teachers exist.
  A provider whose balance stays below its monthly costs for `CLOSURE_GRACE_MONTHS` closes;
  its students are re-allocated.
- **Underserved areas**: a government may offer a construction contribution or an availability
  contract for seats in a named area (`offer-education-contract`), paid only for seats actually
  staffed and open.

### Scholarships

- **Eligibility is a status of students, counted per provider and tier**, set at the exam
  from the score band and the policy's tiers (preferred: above 90 merit, an upper tier for
  excellence), renewed each year under the policy's conditions.
- **The money goes to the school**: the tier's increment is paid in `scholarship-payment` with
  the base payment.
- **Eligibility is not a transfer**: scholars are allocated first to the schools they prefer,
  but only to seats they can reach; the page reports eligible scholars and scholars who moved.

### School transport

- Until mobility lands, a school bus extends a zone's reach to schools within the policy's bus
  travel time, at a cost per student and kilometre, paid by the policy's payer.
- With the mobility record, school buses become a service on the road graph with capacity,
  congestion and boarding areas, and travel time feeds attendance.

### Commands and policies as data

Every lever is a policy in the policies-as-data catalog, enacted by a government holding the
`education` power with `enact-policy`, and read with `policyFor` for the provider's territory:

| Key                  | Policies (preferred first)                                        | Parameters                                                         |
| -------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| `school-funding`     | `per-student-payment`, `vouchers`, `block-grant`, `state-schools` | amount by stage, track and region; fees allowed                    |
| `school-progression` | `strict`, `compensatory`, `automatic`                             | remediation recovery, dropout after compulsory age, subject spread |
| `school-exams`       | `national-1-100`, `none`                                          | exam grades, pass, scholarship and excellence thresholds           |
| `secondary-tracks`   | `strategic-funded`, `all-funded`                                  | funded track list, review interval in years                        |
| `scholarships`       | `merit-tiers`, `none`                                             | tier thresholds and increments, renewal conditions                 |
| `school-transport`   | `public-buses`, `family-paid`, `none`                             | bus travel limit, cost per student-km, payer                       |
| `school-staffing`    | `standard`                                                        | students per teacher, class size, school hours, compulsory age     |

Stages and the track catalog are content; a policy chooses among them. Parameter ranges reject
thresholds out of order. A track review is an `amend-policy` on `secondary-tracks`, and its
review interval lets the page prompt every few years.

### Systems and ownership

- **`education`**, a new system, monthly after the census: attendance, payments, operator
  appraisal, openings and closures. It owns every provider's `Enrollment`, scholarship
  counts and `stats.education`.
- **`academic-year-ends`**, a yearly scheduled event: learning, exams, progression,
  graduation, allocation of the next year's students.
- Qualification awards go through ADR-033's requests; teachers are filled by the census.

### Performance

Allocation runs once a year over zones and providers; the monthly step touches each
provider's table once. The cost grows with campuses and zones, not residents.

### Renderer and inspector

- **Inspector, on a school building**: its provider, operator, seats by stage and the
  binding constraint, enrolled students by grade, repeaters, scholars, teacher positions
  filled and required, monthly income by payer and costs, months of reserve.
- **Education panel**: enrollment and unmet demand by cause, exam band distribution, repetition
  and completion rates, graduates by qualification against positions demanded, scholarship
  eligibility and uptake, public cost by flow.
- **Overlay**: each zone shaded by its unmet share, with the reason on hover.
- New `WorldChange`s carry providers and a monthly education summary; enrollment tables stay
  in the worker and reach the page only when a provider is inspected.

### Fertility

Residents of 15 to 24 have 0.022 children each a year and those of 25 to 44 have 0.026, counting
every resident, men included: about 1.5 children per woman, as Argentina's age-specific rates of
the early 2020s give. The game setting `fertility` keeps the earlier rates as `high` (0.035 and
0.055, about 2.9 children per woman), which saves from version 53 and earlier play by; care that
follows births follows the same rates.

A grown city is young, since its residents mostly arrived as young adults; the 0–4 band starts
near 10% and settles near 5%. Once it stops growing it ages gradually. With arrivals refilling
the 4% who leave each year, its residents over 65 go from 6% to 21% in fifty years, its workers
from 49% to 46% of residents, and its care need per resident rises 37%, never more than 13% in a
decade. A city nobody moves to peaks about a tenth larger after twenty years and is back to its
size after fifty.

A higher institute (`institute`, 900 students, 45 posts) teaches three programmes after
secondary school, each admitting the secondary qualifications that prepare for it:

| Programme         | Years | Admits                                  | Awards       | Share of entrants |
| ----------------- | ----- | --------------------------------------- | ------------ | ----------------- |
| Teacher training  | 4     | general, sciences, biology, computing   | `teacher`    | 50%               |
| Nursing           | 3     | biology                                 | `nurse`      | 20%               |
| Higher technician | 3     | the technical tracks, sciences, general | `technician` | 30%               |

- **Entrants are the city's own graduates.** At each academic year's close, after the schools'
  exams, 17% of that year's secondary graduates apply: about a third of the half of Argentine
  graduates who go on studying. Seats within an hour by road limit them; when applicants
  outnumber the free seats, each programme is admitted in proportion.
- **Students move on or leave.** 15% of each year's students leave before the next. A cohort
  graduates about half its entrants, swapping its secondary qualification for the programme's
  in the 15–24 band, through `population`'s `qualify` request.
- **The province runs a large town's institutes.** From 5,000 residents, the government holding
  education over the town pays each institute another government owns its month of upkeep and
  payroll (`education-grant`), and lecturers come from the region. A smaller town staffs its
  institute with the teachers its schools leave, and pays for it.
- **State.** Students by programme, admitted qualification and year live in `higherRoll`; the
  month's seats, students, staffing and grant, and the last year's entrants and graduates, in
  `stats.higherEducation`. Both are optional, so earlier saves build institutes without a
  migration.

### Universities and students who move

A national university (`university`, 3,000 students, 210 posts) teaches four five-year
programmes: engineering (`engineer`, 27% of university entrants, from the technical and sciences
tracks and general secondary), economics and law (`professional`, 45%, from any secondary),
computing (`computing-graduate`, 13%, from the computing, sciences and electrical tracks and
general secondary) and the exact sciences (`scientist`, 5%, from the sciences and computing
tracks and general secondary). The other 10% want medicine, which a faculty of medicine
(`medicalSchool`, 1,200 students, 120 posts) teaches in six years to the biology and sciences
tracks and general secondary, awarding `physician`. A scientist holds the posts a building offers for `scientist`, and fills any
sciences-track post. A building lists the programmes it teaches in its type's `teaches`, and its
seats split over them by their shares. A third of each year's secondary graduates apply to a university, about two
thirds of the Argentines who go on studying, and a five-year class graduates 44% of its
entrants.

Medicine is taught at the bedside: a faculty of medicine seats nobody while the city runs no
hospital ward, and no more students than three for each resident physician, who supervise them
through their clinical years; with any staff allowed, every seat is taught. A city whose
university has no faculty of medicine sends the students who want it away to study. The
clinical posts health buildings leave open count as jobs asking for physicians (40%) and nurses
(60%), so a city short of clinical staff keeps the physicians it trains and brings back those
who trained away.

With `studentMigration: "counted"`, the Realistic default, students move as they do between
Argentine towns and their university cities:

- **No university within reach, they leave to study.** University applicants who find no seat
  leave at the academic year's close, holding their secondary qualification. The city keeps them
  in `studyingAway`, where they move on and leave their programmes as its own students do.
- **About 40% come back for a job.** When they graduate, up to 40% return, as long as jobs asking
  for their degree stand open: posts no resident holding it fills.
- **A university draws the region.** Up to 60% of each programme's free first-year seats go to
  students from the region, as many as half the city's free beds, who arrive holding secondary.
- **Graduates without work leave.** A university's graduates beyond the jobs asking for their
  degree leave at 60%, so a university city without offices or plants trains for others.

With `ignored` every student stays home, as in saves from version 49 and earlier. Whoever pays
a city's university of 30,000 residents or more is `universityFunding`: the nation by default,
the province, or the city itself, whose own universities nobody pays for. A smaller city may
build a university, and runs it at its own expense.

### Private universities

A private university (`privateUniversity`, 2,000 students, 150 posts) is a `firm` building: a
firm owns and runs it, and no government places it or pays for it. A firm asks the player for
a site:

- **When it asks.** Once the city passes 100,000 residents, has no private university, and its
  own families who would pay fill at least 15% of the first-year seats from this year's
  applicants, the firm proposes a `firm-request` agreement to the player's government. The
  terms say what it brings (seats, programmes, jobs) and the residents of paying families.
- **The answer.** Accepting names a site (`respond-agreement` with `site`), checked as for a
  building the city places itself; the firm raises it there at no cost to the city, owned by
  the city's businesses, and the agreement completes. A no keeps the firm away three years. An
  offer left unanswered six months lapses (`endReason: "lapsed"`) and the firm asks again a
  year later, with no penalty.
- **Other firms.** `FIRM_REQUESTS` lists each kind of request by its building, offer length and
  waiting times, and when the city is ready for it, so private clinics and schools can ask the
  same way. It teaches economics and law, computing and medicine, the last under the bedside
  rule of the faculty of medicine, with public seats supervised first.

- **Who enrols.** Of each year's applicants to a programme it teaches, the share whose families
  would pay goes private: 30% of the lower middle class, 50% of the middle class, 90% of the
  upper middle class and all of the two richest, nobody poorer, and never more than a fifth of
  the applicants, about Argentina's private share. Those it cannot seat apply to public seats.
  It also takes students from the region into free first-year seats, as a public university does.
- **Tuition.** Households pay each month, per student, a third of a middle-class income, to the
  firm as `tuition`. Its upkeep and staff are the firm's to pay.
- **Closing.** An intake that fills under 40% of its first-year seats is short. After two short
  intakes in a row it announces it closes a year later, admitting nobody meanwhile; the warning
  is in `stats.higherEducation.closing`. On the day, its students move to public seats with room
  in the same year of their programme, and the rest leave to study elsewhere, or with students
  not moving join the public roll.

### What a town without schools or care loses

A game setting, `missingServices`, decides how much families weigh schools and care when they
choose the city. `felt`, the Realistic default, works through what households would recognise:

- **Families hear before they decide.** The region keeps a repute of the city's schools and care,
  shares from 0 to 1 saved as `serviceRepute`. Each week it moves towards today's access: bad news
  spreads 95% of the way in 26 weeks, good news comes back in 10. Arrivals and departures follow the
  repute, not the week's figures, so a shortfall bites gradually and opening schools and health
  posts brings families back sooner than they left.
- **Care is judged by the health post.** The care families weigh is the share of primary visits
  given, times the share of hospital care given at home or in another town of the province. A town
  sending its hospital patients to the province is well served; one with no health post is not.
- **Size decides how much it matters.** Services weigh `r² / (r² + 3,000²)` of their full weight:
  10% at 1,000 residents, half at 3,000, 92% at 10,000. The pull never falls below a quarter
  (`FELT_RULES.floor`), since work still draws newcomers: a town lacking every school seat and
  every visit keeps a quarter of the arrivals it would have from about 10,000 residents, and
  0.15 × 1.5% of its homes a week leave on top of any other reason to go, within the growing
  pace's departure limit.
- **The city ends up smaller, not stopped.** Developers still build for the jobs, and the homes
  families refuse stand empty. On the default 512×384 map at normal pace, a city with no schools
  or clinics stays within a tenth of one with them until it reaches a few thousand residents,
  is 14% smaller at year 10 and 43% smaller at year 20, and still grows each year. One serving
  half its residents is 21% smaller at year 20, and one that opens its services at year 10 goes
  from 14% to 7% behind within a year and stays about 4% behind.
- **The advisor speaks first.** "Fewer families settle" opens once arrivals fall 5%, years before
  the city is visibly smaller. Once the repute trails today's access, `word-spreading` warns of
  the drop still to come while arrivals are unchanged.

`light`, the rule before this, weighs today's access with `r / (r + 2,000)` and counts care sent
away at half. The Relaxed and Sandbox presets use it, and saves from version 43 and earlier keep
it.

### Save migration

With ADR-033's version: the cohorts split into single years by spreading each young band evenly
over its ages; each migrated school's provider gets an enrollment table seeded from today's
`stats.education.students` spread over its grades in the default band distribution; the
no policy is enacted, so every education key reads its catalog default.

## Consequences

### Positive

- **Schools produce graduates**, by qualification, from students who exist, taught by teachers
  who exist.
- **Policies are comparable**: funding rule, progression rule and track list are data, so an
  experiment can run strict and automatic progression, or per-student and public provision, on
  the same seed.
- **Every shortfall has a cause**: no reachable school, no room, no teacher, no track
  equipment, a closed operator.

### Negative

- **Learning is a model with coefficients** that no real data calibrates yet; outcomes are
  experimental, as the spec says.
- **Twenty-five more age bands** change demographics for every system that reads cohorts.
- **A strict policy with too few seats** creates repeaters who take seats from entrants; that
  is the intended trade-off, and a long-run test must show it does not spiral without bound.

### Neutral

- **Tertiary education** runs on programmes rather than school grades: a programme admits
  secondary qualifications and awards one, so universities add programmes and buildings.

## Implementation Plan

Each step is one `feat(civitas)` commit, test first. The first three make the smallest
playable slice.

1. **Single-year ages.** `demography.ts` (`AGE_BANDS`), save migration; a test that a long run
   keeps total births, deaths and population within today's figures. _Collides with
   civitas-tests (demographics, migration): after cause-driven migration._
2. **Seats, teachers and graduates** (playable slice). After ADR-033 steps 1–4: stages as data,
   `Enrollment` without bands or tracks (everyone promotes), seats from classrooms and teacher
   positions, yearly progression and graduation awarding `primary` and `secondary`; tests that
   graduates equal last-grade enrolment and that a school without teachers seats nobody.
3. **Allocation by access and unmet causes.** Using ADR-033 step 5; the overlay and inspector
   for civitas-ui.
4. **Funding and provider finances.** Per-student payments, block grants and public provision,
   operator accounts, openings and closures; a money-conservation test across a closure.
   _After integer money._
5. **Exams, score bands and progression rules.** Learning, thresholds, strict, compensatory
   and automatic rules, remediation, repetition, dropout; an experiment comparing them.
6. **Tracks and skilled demand.** Track catalog, track choice, skilled job mixes in business
   types, modules that limit tracks.
7. **Scholarships.** Tiers, payments, preference in allocation, uptake metrics.
8. **School transport.** Bus reach and cost now; a service on the road graph with mobility.
9. **Higher institutes** (done). Teacher training, nursing and higher technicians from the
   city's secondary graduates, run by the province from 5,000 residents.
10. **A national university** (done). Engineering and economics and law; students leaving to
    study, coming back for work, arriving from the region and leaving without it; the
    `studentMigration` and `universityFunding` settings; the faculty of exact sciences and
    computing (done); medicine at a faculty that needs a hospital ward and supervising
    physicians (done); a private university's enrolment, tuition and closing (done), where it
    stands still to be decided; residencies on the wards that make specialists (done, ADR-035).
11. **Documentation**: rules, world model and roadmap for civitas-docs.
12. **What a town without schools or care loses** (done). The `missingServices` setting, the
    region's repute, the felt size curve and care judged by the health post, and the
    `word-spreading` warning. Saves from version 43 keep `light`.

## Alternatives Considered

### Keep flat capacity, add an education level per city

A city-wide "share educated" figure raised by seats.

- **For**: one number, cheap.
- **Against**: an unexplained bonus; nobody is trained, nothing differs by qualification.

### Individual students

- **For**: exact careers and scores.
- **Against**: the spec asks for cohorts, and millions of residents would not run.

### Age-band enrollment without grades

Students as a share of the 5–14 and 15–24 bands, with graduation as a yearly rate.

- **For**: no change to demography.
- **Against**: no repetition, no grade-level exams, no completion age: everything strict
  progression is meant to show.

### Funding rules

Per-student payments to private operators (preferred), vouchers paid to families, block grants,
and public provision are all kept; the engine does not pick one. The recommendation concerns
the **default** configuration only, which is a question for the user.

**Recommendation**: cohorts by single-year age, grade, band and track per provider; seats
from rooms and teachers; strict progression, exams, scholarships and per-student funding as
the scenario's default policy, with the alternatives selectable as data.

## References

- `apps/civitas/docs/design/education-system.md`.
- [ADR-033](./ADR-033-providers-across-buildings-and-qualified-workforce.md): providers,
  qualifications, access.
- [ADR-015](./ADR-015-parcels-leases-and-a-land-market.md): campuses lease their parcels.
- [ADR-016](./ADR-016-technologies-as-data-kept-by-each-building.md): equipment modules may
  require technologies.

## Notes

The user's answers to the open questions are recorded in
[ADR-033's settled defaults](./ADR-033-providers-across-buildings-and-qualified-workforce.md#settled-defaults).
