# Simulation Principles

## Simulation Design Principles

The game should produce meaningful emergent behavior through
interactions between simulation systems.

Avoid arbitrary bonuses whenever an underlying mechanism can
explain the result.

Building infrastructure should create capacity, accessibility,
or productive capabilities. These should influence economic
actors, rather than directly granting unexplained bonuses.

For example:

- Schools produce educated workers, not GDP bonuses.
- Hospitals provide healthcare capacity, not happiness bonuses.
- Roads improve accessibility and transport capacity, not
  automatic population growth.
- Power plants produce electricity, not industrial demand.
- Parks provide recreational space and environmental benefits,
  which may influence residential desirability.

Every important simulation outcome should have an understandable
causal explanation.

The player's decisions may have positive and negative consequences,
including unintended consequences, delayed effects, and trade-offs.

## Policy Neutrality

The design documents describe proposed policies and preferred
development patterns, not predetermined successful outcomes.

Do not encode political, economic, or architectural preferences
as guaranteed improvements to arbitrary statistics.

Implement their mechanisms, costs, constraints, and incentives.

Allow different and opposing policies to be tested under
comparable conditions.

A policy that works well in one region may work poorly in another
because of differences in demographics, geography, resources,
economic conditions, institutional capacity, or infrastructure.

All important assumptions and coefficients should be documented
and configurable.

The simulation is an experimental model, not a validated
prediction of real-world outcomes.

## Simulation Observability

Treat observability as a core engine capability, not an optional
debugging feature.

The player and developers should be able to understand why
simulation outcomes occurred.

Eventually support explanations for:

- Why population is growing or declining.
- Why a business opened or closed.
- Why a developer decided to construct a building.
- Why a household group prefers a particular neighborhood.
- Why infrastructure is operating below capacity.
- Why a government is experiencing a budget deficit.
- Why a service has unmet demand.
- Why an autonomous government selected a particular investment.

Provide historical metrics, structured events, diagnostics,
and human-readable explanations where appropriate.

Expose bottlenecks, unmet demand, costs, and constraints rather
than relying exclusively on abstract happiness or demand meters.

## State Consistency and Accounting

Define explicit simulation invariants.

Population, money, resources, employment, housing occupancy,
and service capacity must remain consistent across systems.

Prevent accidental duplication of resources or transactions.

Distinguish between:

- Stocks and flows.
- Installed capacity and available capacity.
- Demand and actual consumption.
- Revenue and cash flow.
- Planned and completed infrastructure.
- Nominal and effective service availability.

Use explicit measurement units and simulation time intervals.

Represent monetary transactions consistently and avoid unnecessary
floating-point accounting errors.

Use accounting identities and property-based tests where useful
to detect inconsistencies in the simulation.

## Scenarios and World Generation

Separate scenario definitions from the simulation engine.

A scenario may define:

- Geographic characteristics.
- Existing countries and administrative territories.
- Political systems.
- Initial population and demographics.
- Natural resources.
- Existing cities and infrastructure.
- Initial government budgets and debt.
- Economic conditions.
- Existing laws and regulations.
- External markets and diplomatic relationships.
- Available technologies.
- Objectives and victory conditions, if applicable.

Support both empty worlds and partially or fully developed worlds.

Eventually provide a scenario editor and reproducible procedural
world generation using configurable seeds.

Do not require every game to begin with an empty map.

## Performance and Scalability

Design the engine with large simulations in mind, but optimize
based on measurements rather than speculation.

Prefer:

- Aggregated demographic and economic models.
- Sparse spatial storage.
- Spatial indexes.
- Incremental graph updates.
- Event-driven simulation where appropriate.
- Batched state changes.
- Configurable simulation resolution.
- Cached derived values with explicit invalidation.

Avoid scanning every tile, building, road, or population group
on every simulation step.

Do not serialize or transfer the complete world state to the
renderer on every graphical frame.

Create headless performance benchmarks that can measure simulation
speed, memory usage, and scalability independently from rendering.

Rendering performance and simulation performance should be
measured separately.

## Save Files and Versioning

Treat saved worlds as versioned data.

Use stable identifiers for entities, building definitions,
resources, jurisdictions, policies, and institutions.

Keep saved simulation data independent from rendering and UI state.

Support save format migrations when practical.

A save file should preserve everything necessary to restore a
simulation consistently, including simulation time, random state,
active policies, scheduled events, and relevant historical data.

Clearly distinguish authoritative simulation state from derived
data that can be reconstructed.

Initially, use local browser persistence. Do not require a server
or user account to play.

## Headless Experiments

The simulation engine should eventually support automated
experiments without starting the graphical application.

Examples:

- Simulate a city for 100 years.
- Compare two taxation systems.
- Compare centralized and federal governments.
- Compare transportation investment strategies.
- Compare different healthcare funding models.
- Evaluate education policies across several generations.

Support reproducible initial conditions, seeded randomness,
scenario cloning, metric collection, and result comparison.

Use automated experiments to discover unexpected simulation
behavior and test the interaction between systems.

## Gameplay and Accessibility

This project is a game as well as an experimental simulation.

Complexity should exist primarily inside the simulation engine,
not necessarily in the player's interaction model.

Avoid requiring the player to micromanage every household,
business, road, utility connection, or government institution.

Provide sensible defaults, delegated responsibilities,
automation, understandable feedback, and progressive disclosure
of advanced controls.

The player should be able to enjoy building a small town without
needing to understand every aspect of national economics.

More advanced players should be able to inspect, configure,
and experiment with increasingly sophisticated systems.
