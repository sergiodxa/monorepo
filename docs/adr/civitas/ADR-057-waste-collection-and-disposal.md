# ADR-057: Waste Collection and Disposal

## Status

**Accepted** - 2026-12-22

## Background

Waste is the first of the new city services. It must use what the city already has: trucks drive
the same streets as commuters and wear them, a landfill takes land and lowers land value nearby,
burning waste pollutes the air the exposure model already measures, and missing collection
reaches residents through care need, land value and approval, the way potholes and missing
schools do. It also has to stay cheap at a million residents.

## Context

Real figures this design is calibrated against:

- **How much a city throws away.** Latin America and the Caribbean average 0.9 kg of municipal
  waste per resident a day, 0.6 kg of it from homes ([IDB, Solid Waste Management in Latin America and the Caribbean](https://publications.iadb.org/en/solid-waste-management-latin-america-and-caribbean)).
  The City of Buenos Aires handles about 5,800 t a day for about 3.1 million residents, homes,
  shops and offices together ([Ciudad de Buenos Aires, De residuos a recursos](https://buenosaires.gob.ar/espaciopublicoehigieneurbana/ciudad-verde/de-residuos-recursos)),
  and buried 138,249 t in one month at CEAMSE's landfills, about 4,600 t a day ([AGCBA, Reciclado urbano](https://www.agcba.gov.ar/docs/inf-res20260902_2605--RECICLADO-URBANO.-Resol.-136.pdf)).
  Homes make 55–65% of municipal waste and shops, offices, schools and hospitals 35–45%; factory
  process waste is not municipal waste ([US EPA](https://archive.epa.gov/wastes/conserve/tools/recmeas/web/pdf/05_invst_break_out_res_com_sctrs.pdf),
  [EPA facts and figures 2018](https://www.epa.gov/sites/default/files/2021-01/documents/2018_ff_fact_sheet_dec_2020_fnl_508.pdf)).
- **What collecting it costs.** Collection averages about US$34 a tonne in the region and US$54
  in Argentina; final disposal averages US$20.4 a tonne (IDB, above). Basic collection and
  sanitary disposal costs at least US$35 a tonne, and treatment with recycling US$50–100 or more
  ([World Bank, What a Waste 2.0](https://documents1.worldbank.org/curated/en/697271544470229584/text/What-a-Waste-2-0-A-Global-Snapshot-of-Solid-Waste-Management-to-2050.txt)).
  Buenos Aires spends about 7–8% of its budget on urban hygiene, nearly all of it collection by
  contractors, with daily collection and street sweeping included
  ([Chequeado](https://chequeado.com/ultimas-noticias/leandro-santoro-el-contrato-de-la-basura-en-la-ciudad-de-buenos-aires-representa-el-7-del-presupuesto/)).
- **Trucks.** A compactor truck of about 6 t payload makes two trips a shift, about 12 t a day
  ([IISc, economies of scale in collection](https://wgbis.ces.iisc.ac.in/energy/paper/privatesector/contextualissues/scale.html));
  a rear-loading crew serves about 800 homes a day at the kerb ([MTAS, cost and productivity estimates](https://www.mtas.tennessee.edu/reference/cost-and-productivity-estimates)).
  Road damage grows with about the fourth power of axle load (the AASHO Road Test), so a loaded
  truck wears a street as much as thousands of cars.
- **Where it goes.**
  - A sanitary landfill holds about 0.6–1 t of compacted waste per m³
    ([Open University, required land area](https://www.open.edu/openlearncreate/mod/oucontent/view.php?id=80576&section=5.1),
    [Irish EPA licence](https://epawebapp.epa.ie/licences/lic_eDMS/090151b2808f6e2e.pdf)): at
    10 m of fill, about 0.1–0.15 m² of land per tonne a year, plus 20–25% for cover soil.
  - Incineration with energy recovery yields about 550 kWh of net electricity per tonne
    ([US EPA](https://www.epa.gov/node/141221), [Wikipedia](https://Www.Wikipedia.org/wiki/Waste-to-energy_plant)),
    at a capital cost of about US$450–615 per tonne of yearly capacity
    ([Columbia University](https://earth.engineering.columbia.edu/sites/default/files/content/Viviana-Avalos-Research_Ab-VAA-23ene20.pdf));
    its gate fee runs about twice a landfill's ([UK Parliament, 2003](https://api.parliament.uk/historic-hansard/written-answers/2003/apr/02/waste-management)).
- **What a landfill does to land value.** Landfills taking 500 t a day or more lower nearby
  home values by 13.7% on average, recovering 5.9% per mile of distance; smaller ones 2.7%, with
  1.3% per mile ([Ready 2010](https://ideas.repec.org/a/taf/rjerxx/v32y2010i3p321-340.html)).
- **What uncollected waste does to health.** Children in homes that dump waste in the yard have
  twice the diarrhoea, and where it is burned in the yard up to six times the acute respiratory
  infections, of homes with regular collection (UN-Habitat 2010, in
  [UK evidence review](https://assets.publishing.service.gov.uk/media/57a08a06ed915d3cfd000550/EoD_HD099_Oct2013_Solid_Waste_Mang_SL.pdf));
  open burning adds coughing and respiratory disease ([WHO](https://www.who.int/publications/i/item/B09367)).
- **Who runs it in Buenos Aires.** The City contracts collection by zone to private companies
  and buries what it does not recover at landfills of CEAMSE, a company the City and the
  Province formed to dispose of the metropolitan area's waste.

## Decision

### Waste made

Each building makes waste every day, a share of the city's total:

| Source           | Rate                      | Basis                                                       |
| ---------------- | ------------------------- | ----------------------------------------------------------- |
| Homes            | 0.6 kg per resident a day | IDB domestic average                                        |
| Shops, offices   | 0.8 kg per job a day      | 35–45% of municipal waste from shops and institutions (EPA) |
| Schools, clinics | 0.8 kg per job a day      | the same                                                    |
| Industry         | 1.5 kg per job a day      | offices and canteens of a plant; process waste stays inside |

A typical city then makes about 1.0–1.2 kg per resident a day, between the regional average and
Buenos Aires. Richer classes make more: each class's rate scales with the square root of its
income in baskets, so the top class makes about twice the poorest.

### Collection

- **Depots** are a new building: a yard of trucks with a size (trucks), a cost and staff. Each
  truck collects 12 t a day. A city collects with its own depots, a contractor's, or both.
- **Routes by district.** Each day every district's waste is assigned to the depot that reaches
  it soonest and the destination nearest that depot, both by the district travel times the
  `travel` system already measures. A district is collected while its depot has truck capacity
  left; what is left waits for the next day as a **backlog**, in days of the district's waste.
- **Trucks on the streets.** Truck-km for each district are its tonnes over the payload times
  the route length, both ways. They join the next traffic assignment as heavy vehicles on the
  district's route to its destination, counting 2.5 cars each for congestion, and as wear: each
  truck pass adds the wear of a few thousand cars to every segment on the route. Trucks run in
  the early morning, so they wear streets but do not slow the morning peak.

### Where it goes

| Destination                 | Size              | Cost to the operator                                                              | Land                                 | Pollution and effects                                                                                       |
| --------------------------- | ----------------- | --------------------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Open dump                   | any               | nearly free: a fenced field                                                       | fills about 0.25 m² per tonne        | smoke and smell: PM2.5 into exposure; land value −20% beside it, fading over 2 km; leaches into the aquifer |
| Sanitary landfill           | 200–5,000 t a day | about US$20 a tonne to run, plus cells built ahead                                | about 0.12 m² per tonne at 10 m fill | land value −13.7% beside a large one, −2.7% a small one, fading 5.9% or 1.3% a mile; methane                |
| Sorting and recycling plant | 50–1,000 t a day  | about US$60 a tonne, less sales of materials                                      | a small industrial lot               | diverts 15–25% of what it takes; the rest goes on to a landfill; light noise and traffic                    |
| Incinerator with energy     | 300–3,000 t a day | about US$500 per tonne a year of capacity to build, gate about twice a landfill's | a large industrial lot               | 550 kWh a tonne to the grid; NOx and PM2.5 into exposure; ash, a quarter of the weight, to a landfill       |

An open dump is a destination the player may choose at any time, not only one a city starts
with: it is the cheap answer whose costs arrive later. A sorting and recycling plant earns a
little approval of its own, as residents see their waste sorted, beside what it diverts.

A landfill fills: its capacity is its area times its depth, and a full one closes, stays a
landfill on the map, and keeps lowering land value at half its effect. Closing an open dump
leaves contaminated land that later building must clean up at a cost.

### Uncollected waste

The district's backlog decides everything, gradually:

- **Dirt.** Up to two days of backlog is invisible. Beyond it, the district's dirt rises with
  the backlog and falls as collection returns; the map gets a waste view.
- **Health.** Dirt raises care need through the existing care kinds: primary visits and
  emergencies up to +30% for children in a fully dirty district, and adults' primary visits up
  to +6%, a fifth of children's, more where waste is burned. It builds and fades over months,
  like air and noise. Sick adults miss work: at full illness the workdays the city loses rise by
  one to two percent.
- **Land value.** Homes and shops in a dirty district lose up to 15% of land value.
- **Approval.** Residents judge collection against regular collection, always, as they do
  streets: a few late streets cost nothing, a dirty city several points, with the weight growing
  with city size.
- **Who stays.** Classes tolerate uncollected waste differently (`wasteTolerance`, `by-class` in
  new games): the poorer classes keep arriving while there are jobs and homes they can pay, and
  from the lower middle class up families stop coming and leave, faster the better off they are,
  so a neglectful city grows poorer. When collection resumes, the better-off return gradually.
- **Burning.** A district with more than a week of backlog burns some of it: PM2.5 into exposure.

### Cost per resident

At about 1.1 kg a day, a resident makes about 0.4 t a year. At the region's US$34 to collect and
US$20 to bury, that is about US$22 a resident a year, about US$29 at Argentina's collection cost.
Converted to the game's money by the scenario's wage, the service should take about 3–5% of a
small city's budget with collection by trucks and a landfill, and reach Buenos Aires' 7–8% only
with daily collection, sweeping and recycling. The calibration target is that range.

### Who runs it

The power is **urban services**, held by the municipality in every scenario:

- **City crews**: the city builds depots and pays their staff, trucks and fuel.
- **Contractor**: the city contracts collection by zone at a price per tonne, paid to the city's
  businesses, who run the depots. Cheaper to start, a fixed monthly bill, and a contract the
  city can end.
- **Regional disposal**: a scenario may give a regional government a landfill the city pays a
  gate fee per tonne, as Buenos Aires does with CEAMSE. The city then needs only collection, and
  pays the gate fee from the next month's budget.

### Computation at a million residents

Everything works by district: waste made is summed per district each day from the census
counts the economy already keeps; the depot and destination of each district are looked up in
the `travel` table; truck-km and wear are added to the route a district already has in the
traffic assignment. The daily cost is a few thousand districts, and nothing iterates over
buildings or trucks.

### Trucks on the roads, as built

Each day's truck passes between districts are routed at free-flow speed, since trucks run
before the peak, and counted on every segment in its busier direction. Each road design's
pavement carries some passes a day without extra wear: a street 10, an avenue 50, an arterial
200, a motorway 800 and a wide motorway 1,200. Each pass beyond that wears the pavement like
1,000 cars, a tenth of them in the peak-hour equivalent the wear rate reads, and adds to the
traffic term of the segment's wear only. The over-capacity term and the morning's congestion stay
as the cars leave them. Road damage grows with the fourth power of axle load, so a compactor's
10 t rear axle matches thousands of cars; a thousand keeps the cars' own wear, which already
counts ordinary vans and lorries, as the larger share on a busy street.

- A town of a few thousand sends one to three passes down any street, which its pavement carries.
- A half-full street with 60 passes a day wears about six times as fast as without them; on an
  arterial, which carries 200, the same trucks add nothing.
- Widening the road to a landfill is the remedy available now; more depots and sites spread the
  trucks, and transfer stations come later.
- The monthly report names the potholed street trucks overload most, with its passes a day and
  what its pavement carries, and the streets advisor says the same.

Every trip has a depot or a disposal site at one end, so routing takes one search from each
depot and site, once a month.

The setting `truckWear` turns it on (new games) or off (saves from before version 69, whose
roads keep their wear).

### Settings and saves

- `waste: "collected" | "off"`: collected in Realistic and Relaxed, off in Sandbox. Off makes
  no waste and needs no service, as cities play today.
- Saves before the version that adds it play `off`, and a player can turn it on in a running
  game; the city then starts with a grace month of no backlog before effects begin.

### Built in steps

1. Waste made, depots, trucks, the open dump and the sanitary landfill, with the backlog and
   costs only. A new city starts with the province collecting and burying everything for 80 a
   tonne; the player ends that agreement to run their own service, and can ask the region back
   later. Trucks joined the roads after the bus lines: see "Trucks on the roads, as built".
2. Consequences: dirt, illness, land value, approval and burning, landed close behind step 1,
   since until then an open dump costs nothing beyond its price.
3. Recycling and the incinerator, with its power to the grid and its air pollution, both in
   proportion to what the trucks bring it; a city that leaves its waste uncollected also loses
   families, as it does without schools or care.
4. Contractors per zone and a regional landfill by agreement.

## Consequences

- The first service a player must site carefully: a landfill near homes costs land value and
  approval, one far away costs truck-km and road wear.
- A regional landfill makes the region's choices matter to the city's budget and growth.
- Incineration links waste to the power network.
- The planning advisor speaks for waste, since where a landfill or dump goes is a siting
  choice; its lines voice what residents and neighbours complain of, and leave the remedy to
  the player.
