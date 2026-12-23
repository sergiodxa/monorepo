# ADR-051: Social Classes and Where They Can Afford to Live

## Status

**Accepted** - 2026-12-22

## Background

Rent follows land value since
[ADR-047](./ADR-047-land-value-from-what-is-nearby.md): a home near jobs, parks and the river
costs more than one beside a factory at the edge. The city still has one averaged household on
one wage, so nobody is poorer than anybody else and nobody is ever priced out.

The user expects people who earn less to move away gradually as an area gets dearer. They
defined eight social classes, from extreme poverty to traditional wealth:

- A class is more than a wage: it is income, how stable the work is, savings or wealth, and
  housing.
- People move between classes over years.
- Extreme poverty is something the city causes and the player can reduce.

## Context

- **Qualifications** set wages: each has a `wageFactor` on the base wage. Residents hold them by
  age band, city-wide (`QualifiedPopulation`). Jobs ask for a qualification.
- **Households** are counted per building (`residents`, dwellings let). Their budget is an average
  over the homes they hold.
- **Migration** compares household budgets (`arrivingHousehold`, `residentHousehold`: wages −
  rent − bills − schooling − healthcare) with the region's, and owns every departure.
- **Rent** per home is the rent level × (1 + land value for homes) × floor area. Rent flows to the
  businesses that own homes.
- **Governments** keep approval and a chamber, so a class's demands can reach politics later.

## Decision

### Eight classes

Income is per household per month, as a multiple of the **basic basket** (`basket`). This is
the monthly cost of food, goods and services a household needs, which Argentina's statistics use
for the poverty line. Its food-only part, 0.54 of it in the City's own baskets, is the indigence line. Wealth is in months
of the household's own income.

| #   | Class              | Income (× basket)       | Wealth                              | Work                                            | Housing                                                       |
| --- | ------------------ | ----------------------- | ----------------------------------- | ----------------------------------------------- | ------------------------------------------------------------- |
| 1   | Extreme lower      | below 0.54 (indigence)  | none                                | none, or occasional informal                    | overcrowded, informal settlement without services, or no home |
| 2   | Lower              | 0.54–1                  | none                                | informal or temporary, often support            | shared or substandard rooms, social housing                   |
| 3   | Working            | 1–1.6                   | under 2 months                      | manual, plant, transport, services              | low-rise rented, social housing, the cheapest flats           |
| 4   | Lower middle       | 1.6–2.5                 | 2–6 months                          | technicians, junior admin, small self-employed  | rented flats, modest owned homes                              |
| 5   | Middle             | 2.5–5                   | 6–24 months                         | professionals, teachers, officials, shopkeepers | owned or rented flats in good areas                           |
| 6   | Upper middle       | 5–12                    | 2–10 years                          | established professionals, managers             | large flats and houses in the best areas                      |
| 7   | Upper, new rich    | above 12                | above 10 years, from their own work | owners, top executives                          | towers and houses at the top of land value                    |
| 8   | Upper, traditional | any, mostly from assets | inherited, above 30 years           | assets, little salary                           | the oldest prime homes; owns land and buildings others rent   |

Classes 7 and 8 earn alike. What sets 8 apart is wealth held over generations, and the land and
buildings it owns, not a salary.

### How a household's class is decided

- **Income** comes from work. That is each earner's job wage (its qualification's `wageFactor`),
  or nothing when out of work. Support adds to it: a lower household gets the transfers its
  government pays.
- **Stability:** the share of earners in formal work. Informal jobs pay less and end without
  notice. The informal share grows when unqualified jobs are scarce.
- **Wealth:** savings a household builds from what is left after rent, the basket and taxes,
  and spends when income falls.
- **Class 2 to 6** is set by income and stable work alone: a young doctor with no savings is
  upper middle. Savings only protect a household from falling: it keeps its class while they
  cover the gap.
- **Class 7 and 8** are set by wealth: 7 by wealth the household earned, 8 by wealth inherited.
- **Class 1** is the end of a path, as the next section describes, never one bad month.

### Moving between classes, over years

Every month a share of each class is checked, so moving is gradual and deterministic in
aggregate:

- **Up:** steady formal work for 12 months, a qualification gained, savings past the next
  floor. Class 6 reaches 7 through business income, as the owners of the city's businesses.
- **Down:** losing a job, a rent burden over 30% that eats savings, support withdrawn. A household
  whose savings reach zero while its income is under its class floor drops a class.
- **Traditional (8):** a class-7 household joins only after 25 years in it, which is one
  generation. Its wealth moves by under 1% a year, so it falls only through many bad years.

### Housing and rent

- A class's **rent burden** is rent over its monthly income. In Realistic, over 30% it is stretched, and over
  50% it cannot pay.
- Each month 5% of stretched and 20% of unable households look to move. They take the cheapest
  vacant home in reach that they can afford under 30%, nearest first: in another building, within
  45 minutes of their earners' jobs at peak hour. These moves inside the city belong to housing.
- A household that finds nothing under 30% steps down, in this order, before it leaves:
  1. a home it can pay at up to 40% of income, spending savings on the difference;
  2. a smaller home, fewer m²;
  3. a home farther out, up to 75 minutes from work.
- Only then is it counted, per class, as **unhoused within reach**. Then either:
  - **migration** removes it as a departure with cause `priced-out`, booking its savings like any
    other departure, when it has savings or the region pays better;
  - or, when it can pay nowhere and has no savings or support left, it reaches class 1, sharing
    a home (overcrowding) or settling informally (step 3).

  Departures thus happen in one place and are never counted twice.

- **Scarcity:** the rent level is `rent × (1 + 0.5 × max(0, 1 − vacancy / 5%))`, so at most ×1.5.
  A city with no empty homes asks up to 50% more, and building homes or raising density visibly
  eases rents. The rent flow to businesses stays as it is; where that money goes belongs to the
  credit and investors work.
- **Slack:** past 5% vacant the level falls, down to ×0.7 at a fifth of homes empty (×0.85 on
  soft pressure; off holds it at ×1). Below ×1 it moves at most 2 points a month, so a city
  takes over a year to reach the floor and never swings between empty and full. At ×0.7 every
  home's rent still covers its upkeep more than ten times. Land value follows access to jobs, so
  it saturates in a large dense city; without the fall, households that left made nothing
  cheaper and the city swung across the line where the region pays better.
- Developers see it twice: residential demand already counts vacant homes against new building,
  and the land a developer bids for is worth the rents it expects at the fallen level.
- `vacancyRents` is a game setting: `fall` in every preset, `hold` in games saved before it.

### What migration reads

- `householdBudget(world, class)` gives a class's monthly budget: wages at its qualification
  mix, rent at the asking level with scarcity, bills, schooling and healthcare. Migration decides
  arrivals per class against the region's reference income for that class. Each class's arrivals
  are capped by the vacant homes it can afford and the open jobs at its wage tier.
- The arrival report gains a `classes` breakdown.
- Stats give each class's **median rent burden**, and the city's, so Why? and the growth curves
  can name housing cost when it binds.

### Extreme poverty is the city's result

- Class 1 grows from what the city lacks: affordable homes, unqualified jobs and support. It
  shows as:
  - **overcrowding:** more people in a home than it has room for;
  - **informal settlements:** homes built on land nobody zoned, without water, electricity or a
    street;
  - **people without a home.**
- The player reduces it with social housing, services reaching settlements (upgrading), jobs and
  support. Upgrading a settlement turns it into a neighbourhood with services, and its people
  stay.
- Reports carry the exact reason, for example "1,200 people without a home: no vacant home under
  30% of their income within reach of work". The advisors voice it in their own indirect words.
- A settlement's effect on land value is only what it physically lacks (a paved street,
  drainage), never who lives there.

### What each class does differently

| Class | Shops and goods            | Schools and clinics  | Travel                | Asks of the government                                           |
| ----- | -------------------------- | -------------------- | --------------------- | ---------------------------------------------------------------- |
| 1–2   | basics, local              | public only          | walking, bus          | housing, support, services                                       |
| 3–4   | basics, some durable goods | public, some private | bus, train, motorbike | jobs, transport fares, public schools and clinics                |
| 5     | broad                      | mixed                | car or transit        | safety, schools, transit, taxes                                  |
| 6–7   | broad, luxury              | private              | car                   | safety, low taxes, roads                                         |
| 8     | luxury, imported           | private              | car, chauffeur        | low taxes, property rights; sways approval and the chamber later |

### The start and arrivals

- The starting mix follows public figures for the City of Buenos Aires:
  - INDEC's Permanent Household Survey (EPH) for poverty and indigence;
  - the City's statistics office (IDECBA) for income strata;
  - UCA's Observatory of Argentine Social Debt for informality.

  | Class | Share | Basis                                                                                                       |
  | ----- | ----: | ----------------------------------------------------------------------------------------------------------- |
  | 1     |  4.5% | IDECBA, indigent households                                                                                 |
  | 2     | 12.8% | IDECBA, poor not indigent                                                                                   |
  | 3     | 18.6% | IDECBA, vulnerable and fragile middle, 1–1.59 CBT                                                           |
  | 4     | 20.8% | derived: IDECBA's middle class (1.59–5.09 CBT, 53.5%) split at 2.5 CBT, spread evenly on a log-income scale |
  | 5     | 32.7% | derived the same way                                                                                        |
  | 6     |  8.7% | derived: IDECBA's well-off (5.09 CBT and up, 10.6%) less classes 7 and 8                                    |
  | 7     |  1.0% | assumed: a Pareto tail with α = 2 above 5.09 CBT puts 18% of the well-off above 12 CBT                      |
  | 8     |  0.9% | assumed: half of that tail, unsourced                                                                       |

  Sources, all read in the documents themselves:
  - IDECBA, IR 2060, _Indigencia y pobreza por ingresos y estratificación, 2do. trimestre de 2026_,
    September 2026: the household strata above, of 1,379,000 households. Its vulnerable and fragile
    figures are indicative, with a coefficient of variation of 10–20%.
  - IDECBA, IR 2078, _Líneas de pobreza y Canastas de consumo, noviembre de 2026_, December 2026:
    the stratum cut-offs, with the food basket at 0.54 CBT and 4 CT at 5.09 CBT for a family of four.
  - INDEC, _Incidencia de la pobreza y la indigencia en 31 aglomerados urbanos, primer semestre de
    2026_, 24 September 2026: 8.9% of the City's households poor and 1.7% indigent. INDEC values the
    poverty line with a regional basket cheaper than the City's, so the mix follows IDECBA.
  - Informality: UCA-ODSA (_La informalidad laboral, la nueva "normalidad"_, May 2026) gives only
    national figures (54.5% of workers unregistered); for the City, IDECBA IR 2081 (third quarter of 2026) gives 26.7% of employees without pension deductions. No UCA figure for the City was read.

  **Unverified:** the split of the middle class at 2.5 CBT, the share above 12 CBT and the split
  between classes 7 and 8 have no source yet. EPH income deciles would settle the first two.

- New arrivals bring the region's mix, weighted by what draws each class. Unqualified jobs and
  cheap homes draw classes 2–3, and professional jobs draw 5–6.

### Scale: what state is kept

Eight classes × age bands × qualifications per building would be about 1,000 numbers a
building, far past the budget. The kept state:

- **Per building:** households per class, 8 integers. 10 million residents in about 300,000
  buildings is 2.4 million integers, about 10 MB.
- **Per district:** overcrowding, informal homes and people without a home.
- **City-wide:**
  - class × qualification (8 × about 10);
  - class × age band;
  - savings per class;
  - the formal share per class.

  Movement uses these matrices, and the per-building counts follow.

A building therefore knows how many households of each class live there, and the city knows
what each class's people hold. A building does not know its residents' ages or qualifications,
which no system needs at that grain.

### Presets

| Preset    | Stretched at | Unable at | Moving each month (stretched / unable) | Scarcity term | Class movement |
| --------- | -----------: | --------: | -------------------------------------: | ------------: | -------------- |
| Realistic |          30% |       50% |                               5% / 20% |    up to +50% | full           |
| Relaxed   |          40% |       65% |                             2.5% / 10% |    up to +25% | half as fast   |
| Sandbox   |          off |       off |                                      0 |           off | off            |

### Steps

1. **Classes and housing:**
   - per-building class counts and the starting mix;
   - rent burden, moves within the city and unhoused-within-reach counts for migration;
   - scarcity, `householdBudget`, median rent burdens;
   - the census and a `households` map view.
2. **Movement between classes:**
   - savings, stability and moves up and down;
   - the traditional class;
   - each class's shopping, schools and clinics, and travel.
3. **Informal settlements and support:**
   - overcrowding, informal settlements and people without a home;
   - support transfers, social housing and upgrading;
   - demands on the government, and class 8 in politics, with civitas-gov.

### Politics (step 3, with civitas-gov)

- **Approval groups:** approval is computed per (age band × class) group, weighted by headcount ×
  `influence`. Influence is 1 for every class except 8. Expectations are kept per class, so a
  class used to good service judges a cut harder.
- **Housing provides, for each class:**
  - adults per age band;
  - its own outcomes for income, employment, affordability and unserved school and clinic
    places;
  - its weights over components, from the demands table above.
- **New components** (safety, fares, taxes, roads, property rights) join as their systems measure
  them. Taxes are measured by governance, as the tax burden on the class's households.
- **The chamber:** class 8 sways vote shares at elections through its influence-weighted approval
  of the executive, not through seats or a separate lobbying mechanic.
- **Support:**
  - is a law in the policy catalog: `social-support/transfers`, with an amount per household per
    month, the classes it reaches (1–2 by default) and a monthly ceiling;
  - is paid from the enacting government's account under the ledger reason `social-support`,
    scaled pro rata when the ceiling or the treasury binds;
  - `social-support/none` is the default, and `social-support/in-kind` (subsidised housing) comes
    later.

### Wages by qualification (step 2, first part)

- Each building type lists the shares of its jobs that need a qualification (`posts`); the rest
  need none. Shops ask secondary school of a third of their staff; offices the computing track
  and technicians; workshops and factories the mechanical and electrical tracks; power plants,
  pumps and wells only electricians, mechanics and technicians. Schools and health buildings
  list none: their staff premiums stay with the services that pay them, so nobody is paid twice.
- Each month the posts are filled from the workers holding each qualification, best-paid first.
  Residents of working age count by their bands' participation, scaled to the jobs filled, so
  unemployment and inbound commuters spread over every qualification alike.
- A post a holder fills pays that qualification's `wageFactor`. A post nobody qualified fills is
  taken by someone holding less, who earns by what they hold. A post that needs nothing pays the
  basic wage, whoever fills it. Schools raise incomes only together with the jobs that use what
  they teach; workers left holding a qualification no post uses are reported as unused, for the
  advisors to name.
- The basic wage is 0.936 of `prices.wage`: a growing city with the starting qualifications pays
  jobs 1.07 basic wages on average, so its total wage bill stays what flat wages paid.
- `wages` is a game setting: `qualified` in every preset, `flat` in games saved before it.
- Household budgets for migration use the city's average pay per job. Regional wages for
  residents working outside the city stay at `prices.wage`.
- Three degrees pay what professional work pays: engineers 2 basic wages, accountants and lawyers
  (`professional`) 1.9, computing graduates 1.8. Office towers and skyscrapers ask a degree of
  nearly a third of their staff, smaller offices of a sixth, and power plants, waterworks and factories
  ask for a few engineers. Scientists (`scientist`, 1.9) hold 2% of tower and skyscraper posts,
  for research and analytics, and 1% of factory posts, as chemists; with no post open to them
  they take sciences-track posts. Until the city has universities, its graduates are the ones who
  arrive holding a degree: about 7% of working-age arrivals.
- A technician post no technician fills goes to a secondary technical track, paid that track's
  wage (`SUBSTITUTES`): electrical, then mechanical, then construction, and computing last, after
  the office posts that ask for it. Firms ask for about 9% of their staff as technicians, while
  about 6% of working-age residents hold the degree, and Argentina's technical schools train for
  exactly those benches.

### Pensions (step 2, second part)

- Every resident aged 65 or over draws a national pension of 0.55 of `prices.wage` a month,
  paid from outside the city into the households' account and spent like any other income. In
  the City of Buenos Aires in the third quarter of 2026, people drawing income from outside work
  received on average 0.57 of the basic basket of a family of four, and one wage buys about one
  such basket (IDECBA IR 2082 and IR 2078).
- Pensions are untaxed and leave each household's budget for moving untouched: they are paid the
  same wherever a retiree lives, so they never decide where a working household goes.
- A well-run city of 108,000 at year 20 draws about 5M a month in pensions, 6% of its wage
  bill; its households spend 10% more and its treasury holds 12% more than without them.
- The setting `pensions` (`national`, `none`); a save from before it keeps `none`.

### Shopping in the region (step 2, third part)

- Households buy from the city's businesses only as far as its shops serve them; the rest is
  spent in the region, outside the city's books, with its turnover tax. Coverage is staffed shop
  and mixed-use jobs against the 0.12 shop jobs a resident's spending supports.
- Daily needs, 60% of spending, stay once a quarter of those shops are open; the rest stays as
  coverage nears three quarters. A starter town's shops cover it, so its first years play as
  before.
- Measured over 20 years on a 512×384 grid: a well-run city's shops cover 80–100% and nothing
  leaves; a workshop town (no commercial land) falls to 15% coverage by year 20, spends 64% of
  its household budget in the region, and collects 27% less turnover tax.
- The month's economy report carries the local share and the amount spent away, and reports
  `economy.shopping-away` while more than 10% leaves.
- The setting `shopping` (`local-shops`, `anywhere`); a save from before it keeps `anywhere`.

### Housing tenure (step 2, fourth part)

- Each class owns, rents, or lives informally or in a lent home in fixed shares. Renters pay
  their home's full rent in cash, owners pay a fifth of it in building fees and upkeep
  (`OWNER_COSTS`), and informal and lent homes pay nothing. A building pays by its residents'
  classes, and the same cash share is the rent burden a class weighs when it chooses a home or
  moves, so what it pays and what it feels agree.
- Market rent, land value, developers' returns and parcel prices keep the full rent: an
  owner-occupied home is sold rather than let, at a price its rent sets.
- Turnover tax is charged on businesses' exports, rent and local sales, so the rent households
  no longer pay leaves its base, and the spending that replaces it in the city's shops mostly
  restores it: turnover tax moves within a few percent while local spending rises by a third.
- The rent owners no longer pay is paid by nobody. Only real renters' rent reaches the city's
  businesses, and through dividends, the classes that own homes to let.
- The setting `tenure` (`census`, `everyone-rents`); a save from before it keeps
  `everyone-rents`, which pays every home's full rent and weighs `RENT_SHARE`.

| Class                                 | Own | Rent | Informal or lent |
| ------------------------------------- | --: | ---: | ---------------: |
| Extreme lower, lower                  | 40% |  35% |              25% |
| Working                               | 45% |  38% |              17% |
| Lower-middle                          | 50% |  40% |              10% |
| Middle                                | 55% |  38% |               7% |
| Upper-middle and the two rich classes | 62% |  35% |               3% |

Weighted by the Buenos Aires mix these give 50% owning, 38% renting and 12% informal.

Sources:

- Whole city, 2025: 52.2% of households own, 36.2% rent, 11.6% hold their home precariously
  (IDECBA data, in OEC–CEPA, _Informe Mercado de Alquileres CABA_, May 2026); 64% owned and
  24% rented in 2003.
- Labiano, _El régimen de tenencia de la vivienda en la producción de nuevas desigualdades en
  la Ciudad de Buenos Aires, 2006–2017_ (Encuesta Anual de Hogares): owners declare about 30%
  more income than renters and 70% more than other tenures (medians about 20% and 60%), and
  renting grew evenly across income quintiles. On declared income owners are about 40% of the
  poorest quintile; counting the rent they save, about 80% of the richest and 10% of the
  poorest. The paper numbers quintiles from the richest.
- ACIJ's VivienDATA on the EPH, first quarter of 2026: 23.4% of people in renting households
  are in the poorest quintile against 16.7% in owning households, and about 35% of the city's
  people live in renting households.

Our own estimate: no source gives tenure by class, so the shares by class are interpolated from
the city-wide split, the poorest quintile (about 45% own, 40% rent and 15% informal, derived
from VivienDATA) and the rising ownership with income Labiano measures. `OWNER_COSTS` stands
for a building's monthly fees (expensas) and upkeep, as a share of its rent.

### Business ownership (step 2, fifth part)

- Residents receive a fifth of the city's business dividends (`RESIDENT_OWNED_SHARE`); owners
  outside the city take the rest, as most of a city's firms belong to national and foreign
  shareholders. Saves from before it keep four fifths (`HOUSEHOLD_OWNED_SHARE`).
- Businesses' profit is about half of what they add beyond utilities and fuel, close to
  Argentina's labour share of 45–50%, so the payout itself stays. With four fifths to residents,
  dividends reached 40–50% of wages; IDECBA puts about 80% of household income in labour, and
  pensions (paid separately) take most of the rest, which leaves property income near a tenth of
  wages.
- Ownership by source was tried: residents owning 90% of rent, 25% of shop income and 5% of
  exports. Weighted by what each earned it gave residents 20% in a city of shops and 18% in a
  workshop town, the flat fifth within two points, so the flat share stands.
- The setting `ownership` (`mostly-outside`, `residents`); a save from before it keeps
  `residents`.

Measured over 20 years on a 512×384 grid with census tenure, both runs capped near 8,300
residents by water: dividends to residents fall from 40% to 10% of wages at year 10, household
spending in the city by a third at year 20 and turnover tax by a sixth; years 1–5 are unchanged,
since businesses pay no dividends before their reserve fills.

In a growing city (seed "growth", normal pace, about 98,000 residents at year 20), tenure and
ownership together leave dividends at 7.5% of wages, shop spending 8% above everyone renting
with residents owning four fifths, turnover tax 6.5% below and the treasury 5% below.

### Who arrives (step 2, sixth part)

- A household moving in takes the class the posts it comes for pay (`arrivalClasses`): the
  city's open jobs at their building type's pay and the region's open jobs at its wage.
- Its income is measured against its own basket, by INDEC's adult equivalents for its size and
  ages (`householdBasket`), with IDECBA's cut-offs: 0.54, 1, 1.59, 2.5 and 5.09 baskets.
- Households have none, one or two earners in the proportion their workers give. Pay spreads
  around each job's average: 27% of employees in the City are unregistered (IDECBA IR 2081) and
  earn about half, and as many earn half again above it, so the wage bill holds.
- Every class follows the wage level, the next part.
- The setting `arrivals` (`open-posts`, `city-mix`); a save from before it keeps the Buenos
  Aires mix.

Measured over 20 years (seed "growth"), the lower middle, middle and upper middle classes hold
about half of households from year 1 in a well-run city, a workshop town and a badly run one
alike: the game's wages are the City's, two earners in basic jobs reach the middle class, and the
three cities get the same jobs. Households in the lower class keep 0.52–0.62 of their basket
after rent and bills.

### The town wage level (step 2, seventh part)

- A new town pays a share of what the same job pays in the City (`wageLevel`, `wage-level.ts`).
  It starts at 0.65, where about a quarter of households are lower middle class or above.
- The level moves toward what the city's labour market calls for, by at most 0.005 a month up
  and 0.0025 down. Two things earn it, measured each month:
  - posts that pay more: the average post pay at what fills each post, from 1.07 (a town of basic
    jobs) up to 1.35 (posts as qualified as the City's);
  - posts nobody fills: up to the City's level when 10% of the posts stand empty.
- Posts the region's commuters fill earn nothing, so residents leaving a badly run city leave
  the pay of those who stay where it was.
- Years alone earn nothing, and nothing reads how well the city is run.
- Everything paid as a wage in the city follows the level: posts, care workers, recruitment
  premiums and municipal pay. The region's pay to commuters stays at the town's starting level.
- What a household keeps in the region, against which newcomers weigh the town, loses the same
  share of pay the town's start does while the region's rent stays: a regional household keeps
  about two thirds of its pay, so at 0.65 it keeps about half of what it would at the City's.
- Families leaving a town short of schools, care or waste collection come from the better-off
  first (`serviceLeavers`): against the lower middle class, the middle class leaves 1.6 times as
  readily, the upper classes 2.5–3 times, the working class 0.7 and the lower 0.25–0.4. They can
  afford the move and have work to go to. These are the same departures, at the same pace and
  with the same warnings before them, now taken from different classes. No household changes
  class.
- Workdays lost to untreated illness (`stats.healthcare.workdaysLost`) come out of pay.
- The setting `wageLevel` (`town`, `city`); a save from before it keeps the City's pay.
- The 0.65 start and the 1.35 ceiling are estimates. 0.65 matches the median of the City's
  unregistered and self-employed workers against the basket of a family of four.

### Step 1 as built

- `housingPressure` is a game setting: `full` in Realistic, `soft` in Relaxed, `off` in Sandbox
  and in every game saved before it existed.
- A household's class is a label in step 1: the starting mix sets it, arrivals bring the
  Buenos Aires mix, births follow their parents' classes. Step 2 moves people between classes
  from the jobs they hold.
- Each class earns the middle of its band (classes 7 and 8: 18 baskets), and the basket is one
  month's wage. Classes 1 and 2 carry a third and a half of a home's rent, since they live in
  rooms of shared homes; step 3 turns that into overcrowding. Class 3 carries three quarters,
  since it rents a building's smaller units: at the full rent, the cheapest flat in a city whose
  every street is near jobs cost it over 40% of its income, and class 3 left every large city.
  Burden at the same rent then falls from each class to the next.
- Scarcity moves the rent level gradually: up by at most 2 points a month and down by 5, so a
  city that fills up sees rents climb over about two years rather than overnight.
- Scarcity lifts rents only while the city's households closed the previous month even or
  ahead. Once they spend more than they earn, the premium falls, so rents settle at what tenants
  can pay. Until incomes follow classes (step 2), that keeps the premium near zero in a full city.
- Residents still paying more than the fallback share after the search for a cheaper home are
  priced out. Each week migration takes a share of them out of the city, by their own classes,
  from the dearest homes first, and reports it as `migration.left.priced-out`. The planning
  advisor raises `planning.priced-out`.
- Burdens are measured at each month's start; moves and unhoused households are counted for
  the month. Placement walks homes dearest first, richest class first, so its cost grows with
  homes only on days when someone looks for one.

- Migration (civitas-experiments) takes a budget per class and owns `priced-out` departures.
  Qualifications and wages (civitas-services) decide each household's income. Approval and the
  chamber (civitas-gov) take class demands in step 3.
- A building gains eight counts, so saves move one version. Old saves split their residents by
  the city's wage mix.
- Moving runs over vacant homes by district with the travel skims already computed, so its cost
  grows with the number of districts, not of buildings.
- Step 1 lands after civitas-experiments' growth curves, so their figures stay comparable.
