# Architecture, Buildings, and Urban Development

## Purpose

This is a long-term design reference for the city and country simulation game. It describes an architectural and urban-planning philosophy, not a mandatory architectural style or the scope of the first playable prototype.

Implement these ideas through configurable, composable building definitions, planning rules, economic decisions, and simulation mechanics. Do not hardcode one country's regulations, climate, architectural traditions, or construction prices. The player should be able to establish different standards in different jurisdictions and observe their consequences.

The initial renderer should remain a simple top-down Canvas 2D map using colored footprints and functional labels. Detailed architecture and visual assets are future work. Modeling the physical and functional characteristics of a building must not depend on rendering it realistically.

## 1. Architectural language

The preferred architectural pattern is a coherent, human-scaled urban environment with visually ordered, durable buildings that work together without being identical.

For medium and taller buildings, encourage a tripartite composition:

- **Base:** the part of the building that interfaces with pedestrians and streets. It may contain entrances, residential lobbies, commercial premises, covered galleries, landscaping, or other functions appropriate to the plot.
- **Body:** the main floors, with consistent proportions, rhythms, openings, materials, and alignment.
- **Crown:** a deliberate upper termination, such as a cornice, setback, terrace, roof, or parapet. Mechanical equipment should be integrated rather than visually dominating the roof.

The composition should adapt to building height and use. A five-story residential building, a twenty-story mixed-use building, and a two-story house should not be forced into identical proportions. Small houses can express base/body/crown in simpler ways through their plinth, openings, and roofline.

Prefer ordered facades, legible entrances, vertical or horizontal rhythms appropriate to the design, and selective symmetry. Symmetry is a desirable pattern, not a requirement for all parcels or floor plans. Allow contemporary or traditional materials and regional variations. Durable finishes and maintenance performance matter alongside appearance.

Encourage compatible proportions and facade rhythms within the same block while allowing different owners, architects, colors, materials, styles, and building heights. Avoid making the city look like a collection of cloned buildings.

## 2. Plots, party walls, and mixed heights

Buildings should respond to actual site constraints:

- Plot frontage, depth, geometry, and permitted building envelope.
- Adjacent buildings, party walls, access, street width, and orientation.
- Daylight, wind, privacy, vegetation, water management, and local climate.
- Parking requirements, utility connections, accessibility, and construction feasibility.

On narrow urban plots, allow buildings to share party walls or build to their side boundaries, subject to applicable rules. Blind side walls should be treated as intentional, durable surfaces without decorative imitation windows. Exposed walls may remain visible when adjacent properties have different heights.

Do not require every development to have side setbacks. On larger lots, side gardens and detached configurations can be appropriate.

A streetscape may mix one-, two-, and three-story houses with five-story or taller apartment buildings. Permit gradual redevelopment of individual parcels without demanding that an entire neighborhood change at once.

Model building envelopes, maximum heights, setbacks, site coverage, floor area, lot subdivision and assembly independently. Give jurisdictions the ability to set these rules by district, street type, and land use.

## 3. Individual houses and courtyard houses

Provide house patterns for different parcel sizes, useful densities, and household incomes:

- Compact houses using nearly the entire frontage.
- Narrow two- or three-story urban houses.
- Houses with a front garden, rear garden, both gardens, or side gardens.
- Houses with no private parking, one parking space, or two spaces.
- Larger family homes with additional service and recreation areas.
- Townhouses and small attached housing developments.

A particularly important pattern is the **courtyard house**: buildings arranged around an open private interior garden, rather than relying exclusively on front and rear windows or narrow side setbacks.

Courtyard houses should support:

- A genuinely usable courtyard or garden, not merely a tiny shaft.
- Residential rooms oriented toward a private, sheltered outdoor space.
- Daylight, cross-ventilation where feasible, and separation from neighboring views.
- Galleries, pergolas, shaded terraces, outdoor dining, planting, and recreational spaces.
- Safe drainage, easy maintenance, and climate-appropriate vegetation.
- Alternative privacy rings: a public-facing entrance and guest/office area, a private family area around the garden, and service circulation where lot size allows.

A courtyard is an option, not a guarantee of good daylight or ventilation: its dimensions, surrounding height, orientation, and climate affect performance. Model these relationships at a level appropriate to the simulation. A narrow lot may still use a courtyard efficiently; a large plot may accommodate multiple gardens.

The game should reward actual livability and land-use efficiency, not one prescribed house shape.

## 4. Residential buildings

Support multiple unit sizes and household types within multifamily buildings.

Illustrative unit programs discussed previously:

| Unit          | Approximate area | Example use                          |
| ------------- | ---------------: | ------------------------------------ |
| One-bedroom   |            40 m² | Singles, couples, smaller households |
| Two-bedroom   |            80 m² | Smaller families                     |
| Three-bedroom |           120 m² | Larger families                      |

These are design examples, not minimum legal areas or mandatory unit sizes. The game should support other sizes, layouts, and combinations based on costs, household needs, and local regulations.

A building can contain different unit sizes, tenures, and uses. Model usable floor area separately from gross constructed area, circulation, mechanical spaces, parking, and common facilities.

Apartment buildings should be able to provide some combination of:

- Lobby, reception, access control, deliveries, and building management.
- Laundry facilities.
- Gymnasium.
- Pool and recreation areas.
- Shared garden, terraces, or roof amenities.
- Coworking spaces or study rooms.
- Multipurpose rooms.

Do not require every building to include all amenities. Smaller floor plates and lower unit counts may justify fewer common facilities. Amenities consume area, capital, staffing, water, electricity, and maintenance funds; they may also increase rental desirability and quality of life.

## 5. Mixed-use development

Allow shops, services, offices, apartments, and shared amenities within the same building and block.

Examples include a residential building with a neighborhood convenience store, pharmacy, bakery, cafe, or small professional office on the ground floor. A commercial coworking space may also generate rental income for a building or development.

The ground floor should respond to the street:

- Commercial frontage where foot traffic and demand justify it.
- Residential entrances and gardens on quieter streets.
- Accessible entrances for all public-facing functions.
- Deliveries and waste handling that do not unnecessarily disrupt pedestrians.

A mixed-use building is not simply a graphical variant of a residential building. Its units have multiple capacity types, occupancies, schedules, resource flows, and income streams.

## 6. Parking, access, and streets

Allow underground parking, including one or more basement levels, when plot width, construction cost, geology, groundwater, and demand make it viable. Parking is a building capacity and cost, not just a visual prop.

For narrow lots, a carefully designed single-lane ramp with appropriate passing or maneuvering arrangements may use land more efficiently than a wide two-lane ramp. The actual geometry, safety, and capacity must be validated; do not treat this as universally appropriate.

Parking access should not dominate the facade or needlessly interrupt sidewalks, landscaping, or commercial frontage. Model competing uses of frontage and the effects of parking requirements on development costs and walkability.

Encourage pedestrian-friendly streets with continuous usable sidewalks, safe crossings, shade, street trees, lighting, and convenient local destinations. Tree placement must consider utility corridors, ramps, entrances, available soil, and maintenance.

Support multiple parking policies, including requirements, maximums, priced on-street parking, shared parking, and reduced minimums near good public transport. Their results should follow actual travel demand.

## 7. Building services and energy

### Thermal comfort and HVAC

Buildings should have a credible strategy for thermal comfort based on climate, envelope design, solar exposure, ventilation, occupancy, and equipment.

Allow alternative configurations:

- Central or shared HVAC with individual dwelling controls and separately measured or allocated consumption.
- Concealed multi-split systems.
- Other appropriate heating, ventilation, and cooling solutions.
- Shared areas operated by building management according to occupancy and climate.

Avoid conspicuous, uncontrolled placement of individual air-conditioning units on primary facades. Provide service zones, roof space, equipment screening, ventilation, maintenance access, and drainage.

A central system is not necessarily cheaper or more efficient in every building. Model installation cost, maintenance, losses, equipment life, operating costs, comfort, and redundancy. Account for local climate rather than making cooling universally mandatory in residential buildings.

### Solar and batteries

Support rooftop solar generation at building or individual-unit level, shared ownership, metering, battery storage, and optional grid export.

A building's solar allocation can prioritize:

1. Immediate on-site consumption.
2. Common-area loads.
3. Participating units.
4. EV charging and storage.
5. Exporting eligible surplus to the electrical grid.

Allocation order and billing arrangement should be configurable.

For illustration, if a building generates 100 kWh during a period and consumes 30 kWh directly, the remaining 70 kWh can be stored, used by other loads, allocated to units, curtailed, or exported. A hypothetical tariff of 0.70 currency units/kWh for imports and 0.50 for exports makes direct consumption financially preferable to exporting and later repurchasing the same amount. These are scenario parameters, not real-world rates.

Model roof area, shading, weather, capacity, demand timing, storage losses, and grid constraints. A tall residential building with a small roof relative to total usable area should not magically produce enough energy for all its residents.

### EV-ready parking

Allow regulations requiring every parking space in new developments to be ready for an EV charger, with capacity and installation options.

- Connect chargers to the relevant dwelling's consumption meter or enforce equivalent individual metering.
- Distinguish an EV-ready conduit from installed charging equipment.
- Model shared electrical capacity and managed charging.
- Where available, use daytime solar surplus for charging.
- Support public or guest chargers, tariffs, accessibility, maintenance, and capacity limits.

EV adoption and charger utilization depend on vehicle affordability and actual demand. See the national infrastructure document.

### Water and environmental performance

Include potable water connections, sewer connections, stormwater drainage, water storage where appropriate, and maintenance. Courtyards, balconies, gardens, terraces, and rooftop systems should not be modeled as decoration alone: they affect runoff, shading, usable outdoor space, maintenance, and potentially heat exposure.

Allow climate-appropriate water conservation and landscaping measures without assuming one universal solution.

## 8. Internet and telecommunications inside buildings

A residential building may purchase a shared high-speed fiber connection and distribute service to individual units and common areas.

The shared network should not mean that every resident belongs to the same trusted local network. The design concept is:

- A common service entry, telecom room, and structured distribution.
- Logically isolated private networks for each dwelling, such as individual VLANs and access-control policies.
- Independent private Wi-Fi coverage per apartment as appropriate.
- Shared connectivity for building management and common spaces on separate networks.
- Capacity planning, access policies, and transparent billing.
- The ability for a household to select or connect its own ISP through the building's infrastructure when supported.
- An optional shared backup Internet connection.

Represent coverage, subscription options, bandwidth, isolation, redundancy, costs, and uptime in the simulation. Do not needlessly model actual packet traffic.

## 9. Institutions and composable construction

Separate buildings from institutions. A school, hospital, university, airport, or other campus may consist of several buildings under a common institution ID.

Examples of modules:

- Classrooms, laboratories, gyms, dining halls, and libraries.
- Medical consultations, surgery, inpatient wards, labs, teaching, and research.
- Parking, transport access, service buildings, and shared utilities.

Association should be explicit through campus membership, circulation, and connections. Two adjacent independent institutions must not merge automatically.

Model capacity limits and shared dependencies. Adding classrooms without staffing, toilets, circulation, or utilities may create a bottleneck rather than a proportionate capacity increase.

See the education and healthcare specifications for institution-specific modules.

## 10. Architectural pattern books and certification

The long-term system should support an extensible architectural pattern book.

A pattern is a documented solution to a recurring problem, with eligibility conditions, benefits, constraints, variants, and measurable outcomes, rather than a single mandatory asset.

Examples:

- Tripartite facade.
- Active ground-floor frontage.
- Courtyard house.
- Narrow party-wall lot.
- Mixed-use building.
- Hidden mechanical equipment.
- Shared fiber distribution.
- EV-ready parking.
- Solar allocation.
- Shaded pedestrian street.
- Compatible mixed-height streetscape.
- Modular institutional campus.

Policies could encourage or require selected patterns. Some may be legally mandatory, while others remain voluntary.

A certification mechanism could evaluate compliance and performance. Distinguish:

- Aesthetic and contextual compatibility.
- Usable space, accessibility, pedestrian interface, and functional layout.
- Energy and resource performance.
- Service infrastructure and future readiness.
- Maintenance and operational feasibility.

Certification should identify which rules are satisfied, partially satisfied, not applicable, or failed, and allow different certification levels. Verified performance should not be confused with a purely aesthetic score.

As an optional future system, pattern books could be distributed as free guidance, paid detailed reference packs, or certification programs operated by organizations in the simulated world. That business model was discussed as a real-world dissemination idea; do not assume it must be implemented as in-game monetization.

## 11. Implementation guidance

Model buildings as data-driven definitions and placed building instances. Keep visual descriptors separate from simulation effects.

Useful concepts include footprint, floor area by use, stories, unit mix, amenity capacities, construction costs, maintenance, resource demands, utility generation, ownership, lifecycle, parcel constraints, and institution membership.

Do not assign fixed desirability bonuses when direct effects are feasible. For example, a courtyard might improve usable outdoor area, privacy and environmental comfort subject to geometry; its desirability then emerges from household preferences and costs.

For the first prototype, support rectangles, basic parcel/zone types, multi-cell footprints, housing and employment capacity, placement validation, and simple building labels. Detailed floor plans, facade generation, energy models, certification, courtyards, and architectural rules are staged future features.
