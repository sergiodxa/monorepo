# ADR-031: Fiscal Federalism, Transfers and Public Debt

## Status

**Accepted** - 2026-12-20

## Background

The player's city collects every tax today. Households pay the city's income tax, businesses pay
its business tax, and the national treasury appears only once, as the founding grant from an
unbounded account. Argentina works differently. The nation levies the income tax and VAT and
returns part of them to the provinces and the capital through _coparticipación federal_. The
city levies gross-receipts and property taxes. Provinces and the city borrow, often against
their share of national revenue.

The principles ask for public debt with authorisation, borrowing, interest and limits through
the accounts, and for intergovernmental agreements such as transfers and co-funded works.
National-infrastructure.md §17 asks to track financing, debt, subsidies and the fiscal cost of
guarantees.

## Context

- **Money moves only through `world.transfer`**, in integer centavos
  ([ADR-010](./ADR-010-integer-money-in-centavos.md)). A bounded account never goes below
  zero, so a loan, a shared tax or a co-funded work is a set of transfers, each with a ledger
  reason.
- **The nation's treasury is unbounded** because no national economy is modelled. Once the
  aggregate regions of [ADR-032](./ADR-032-aggregate-regions-and-flows-across-borders.md) pay
  national taxes, it can be bounded and borrow like anyone else.
- **Tax powers are coarse**: `taxation` is one power, and `TaxRates` holds an income and a
  business rate on every government.

## Decision

### Tax assignment by kind

`TaxKind` grows from `income | business` as bases are modelled (`value-added`, `property` with
parcels). Each government gains `levies: TaxKind[]`, constitutional data, so `taxation` lets a
government set rates only on the kinds it levies, and only within any bounds its autonomy sets
([ADR-029](./ADR-029-institutions-as-configurable-mechanisms.md)). The economy collects each
kind for every government that levies it over the payer's territory, so rates stack: a
porteño's wages pay the nation's income tax, and a business pays the city's gross-receipts tax.

### Revenue sharing

A `RevenueSharingRule` is scenario data:

```ts
interface RevenueSharingRule {
	id: string;
	/** The government whose collections form the pool. */
	collector: string;
	taxes: TaxKind[];
	/** Primary distribution: shares of the pool, each to a government or a fund account. */
	primary: { to: string; share: number }[];
	/** Secondary distribution of one primary share among recipients, by coefficients. */
	secondary?: { from: string; to: string; coefficient: number }[];
	/** Days between settlements; Argentina settles daily, the game monthly by default. */
	period: number;
}
```

Coparticipación is one rule: the nation's income tax and VAT form the pool. The primary
distribution splits it between the nation, the provinces together, a recovery share for a few
provinces and a discretionary fund for national contributions to provinces. The secondary
distribution splits the provinces' share by fixed coefficients. The city's share comes from the
nation's own portion by a coefficient the nation sets, which has changed several times. Every
figure is a scenario value to calibrate, and the scenario documents its source.

The rule is a mechanism, never an outcome. A scenario may replace it with equalisation by need,
a per-capita split or no sharing at all, and an experiment may compare them on one seed.
Discretionary national transfers are agreements (below), drawn from the fund account.

### Public debt

`Loan = { id, borrower, lender, principal, outstanding, rate, termMonths, schedule,
guarantee?, status }`.

- **`borrow { actor, amount, termMonths, lender }`**: the lender is the external market or
  another government. The rate is the lender's base rate plus a spread that rises with the
  borrower's debt service as a share of its trailing twelve-month revenue, by a documented
  curve. The disbursement is a transfer from lender to borrower.
- **Debt service**: each month, interest and principal move from borrower to lender. A
  `guarantee: "shared-revenue"` lets the lender take an unpaid instalment from the borrower's
  next revenue-sharing settlement before it reaches the borrower, as Argentine provinces pledge
  their coparticipación.
- **Arrears**: an instalment the borrower cannot pay is recorded as arrears, with no money
  created. Arrears refuse new borrowing (`in-arrears`), raise the spread, and appear as a
  diagnostic.
- **`repay { actor, loan, amount }`** prepays.

With `debt-limits` on ([ADR-028](./ADR-028-game-modes-switch-institutional-mechanisms-on.md)),
borrowing needs authorisation. A `borrowing` bill goes to the actor's chamber, and, when its
autonomy says so, to its superior's consent. Borrowing is also refused (`over-debt-limit`)
when projected debt service would exceed a share of current revenue, 15% by default, after
Argentina's provincial fiscal-responsibility regime. Without the mechanism, sandbox borrows
freely at the market's priced rate, so debt is a tool in every mode and a constraint only in
constrained ones.

### Intergovernmental agreements

`Agreement = { id, parties, kind, terms, startsAt, endsAt?, status }`, proposed by one party and
accepted or rejected by the others:

| Kind               | Terms                                                        |
| ------------------ | ------------------------------------------------------------ |
| `transfer`         | payer, payee, amount or per-unit formula, period, conditions |
| `co-funding`       | a work command and each funder's share of its cost           |
| `service-contract` | provider, client territory, service, tariff, capacity        |

A co-funded work is a work command (`place-building`, `build-road`, `upgrade-road`,
`build-line`, `upgrade-line`) with `funding: { government, share }[]`. The actor still needs
the power and the jurisdiction. Each share is above zero and below one, the shares add up to
less than one, and each funder's share is rounded down to whole centavos. As the work starts,
each funder pays its share to the actor under `co-funding`, and the actor pays the builders in
full. Both sides keep `co-funding` out of the running budget, with construction. Funders agree
at once:

- a funder the player controls pays what its treasury holds;
- a simulated funder pays out of its running surplus: it agrees when twelve months of last
  month's running surplus cover its share and it is in no fiscal emergency
  (`command.funder-no-surplus` gives both figures);
- a national treasury, unbounded, funds cities through grants and transfers and agrees to no
  single work (`command.funder-national`).

A refusal is `unfunded-share`, and a malformed list is `invalid-funding`. A per-student
transfer from the nation to a province is a `transfer` with a formula read monthly. A
simulated party accepts or rejects by its behaviour
([ADR-017](./ADR-017-simulated-governments-grow-from-passive-to-strategic.md)): a passive one
accepts what its standing rules fund and rejects the rest, giving the rule as its reason.

### Commands

`borrow`, `repay`, `propose-agreement`, `respond-agreement`, `terminate-agreement`,
`set-tax-rate` restricted to levied kinds, and `funding` on work commands. New rejection codes:
`not-levied`, `over-debt-limit`, `in-arrears`, `unfunded-share`.

### State and owner

A new `public-finance` system, monthly, after `economy`, owns `loans`, `agreements` and the
settlement of revenue-sharing rules. Every flow is a `world.transfer` with its reason:
`loan-disbursement`, `interest`, `principal`, `revenue-sharing`, `transfer`, `co-funding`. It
writes nothing else. The economy keeps collecting taxes, now by kind and government.

### The nation's treasury

The funder stays unbounded while the nation has no modelled revenue. When aggregate regions
pay national taxes (ADR-032), the scenario marks the nation bounded, and its deficits are
financed by `borrow` from the external market like anyone else's. The external market then
stays the only unbounded account.

### Save migration

- **Tax assignment**: existing governments get `levies` matching what they collect today: the
  player's city levies `income` and `business`, and the others levy nothing. So an old save's
  books stay identical. The Argentina scenario's new games use the Argentine assignment.
- **Loans, agreements, sharing rules**: empty in migrated saves.

### Performance

Monthly work linear in loans, agreements and sharing recipients: tens to hundreds of
transfers. The economy's collection loops over tax kinds × levying governments per territory,
at most a few per payer group.

## Consequences

### Positive

- **Argentina's fiscal structure is expressible**, and so are unitary or equalising ones, for
  comparison.
- **Debt is honest**: borrowing, interest, arrears and guarantees are all transfers and
  records, and money is conserved.
- **One path for national funding**: founding grants, shared taxes, discretionary transfers
  and co-funded works are all scenario rules or agreements.

### Negative

- **The player's revenue changes** under the Argentine assignment: the city loses income tax
  and gains a shared transfer, so balance must be retuned.
- **More ledger lines** for the page to group.

## Implementation Plan

Spec first. The global order is in ADR-028. Steps of this record:

1. **Loans and debt service** in every mode: `types.ts`, `systems/public-finance.ts`,
   `commands.ts` (`borrow`, `repay`). Tests: conservation over a 30-year loan, arrears creating
   no money, the guarantee intercepting a settlement. _No collision; integer money has landed._
2. **Tax assignment by kind**: `levies`, the economy's collection by government. Tests: a
   migrated save's ledger is identical, and a stacked national and city tax each collect their
   share. _Collides with cause-driven migration in `economy.ts` and its household income; after it._
3. **Revenue sharing**: the rule and its settlement. Tests: settlements sum to the pool, and
   coefficients are applied in order.
4. **Debt limits and authorisation** as a mechanism, once chambers exist.
5. **Agreements**: transfers, co-funded works, service contracts.
6. **Bounded nation**, with ADR-032's national taxes.
7. **Documentation** for civitas-docs, and the ledger grouping by level for civitas-ui.

## Alternatives Considered

### Keep the city collecting every tax, with a national grant formula

- **For**: no change to the player's revenue.
- **Against**: Argentina's defining fiscal fact, the dependence of provinces and the capital on
  national transfers, is absent, and nothing could compare it against alternatives.

### Debt as a negative balance

Let a government's account go below zero, charging interest on the overdraft.

- **For**: simplest.
- **Against**: breaks the non-negative balance invariant. Overdrafts have no lender, term or
  authorisation, and so no limits to legislate.

### Agreements as permanent scenario links

- **For**: simple.
- **Against**: nothing to negotiate, propose or terminate, which removes intergovernmental
  play.

**Recommendation**: tax assignment by kind with configurable sharing rules, loans as records with
a lender, and proposed agreements, as decided above.

## References

- [ADR-010](./ADR-010-integer-money-in-centavos.md): integer money.
- [ADR-017](./ADR-017-simulated-governments-grow-from-passive-to-strategic.md),
  [ADR-028](./ADR-028-game-modes-switch-institutional-mechanisms-on.md),
  [ADR-029](./ADR-029-institutions-as-configurable-mechanisms.md),
  [ADR-032](./ADR-032-aggregate-regions-and-flows-across-borders.md).
- Argentina's Law 23.548 (federal revenue sharing) and Law 25.917 (fiscal responsibility), for
  calibrating the scenario's defaults.
- `apps/civitas/docs/design/national-infrastructure.md` §17.

## Notes

The user answered on 2026-12-20: new Buenos Aires games use Argentina's split. The nation
levies income tax and returns a coparticipación share, and the city levies business tax. Old
saves keep their books.

Step 1, loans and debt service, was built on 2026-12-20 with these choices:

- **The external market is the only lender** for now. Lending between governments needs the
  lender's consent, so it arrives with agreements (step 5).
- **Pricing**: the market's base rate is 8% a year. The spread adds 0.2 × (yearly debt service,
  this loan included, over trailing twelve-month revenue), up to 25 points, and 5 points more
  while any instalment is past due. Revenue is what reached the government's account each month,
  borrowing and founding grants aside, kept by the system for a year.
- **Debt service** is a level instalment. Interest accrues monthly on what is outstanding, and is
  paid before principal. What goes unpaid stays outstanding, accrues interest, and is owed as
  arrears with the next instalment. A repaid loan leaves the books, and its history stays in the
  ledger.
- **`public-finance` runs in the settle phase before the economy** closes the month, so debt
  service lands in the same month's ledger as the taxes that paid it.
- **Amounts in commands are currency units**, like every other amount the page sends.
- **The shared-revenue guarantee** arrives with revenue sharing (step 3), the settlement it
  intercepts.

Steps 2 and 3, tax assignment and revenue sharing, were built together on 2026-12-20, so a new
game never runs with the city's income tax taken away and nothing shared back:

- **A per-game setting decides the split**: `taxAssignment` is `shared` in Realistic (the
  scenario's constitution and sharing rules) and `local` in Relaxed and Sandbox (the city levies
  every tax and nothing is shared). Saves from before levies migrate to `local`.
- **Buenos Aires under `shared`**: the nation levies income tax, and the city and the province
  levy business tax. Coparticipación pools the nation's income tax collected in the city.
  Primary shares are 2.95% to the city, 54.66% to the provinces and 2% to recovery. Secondary
  coefficients give Buenos Aires province 19.93% of the provinces' share and 1.5701 of the 2
  recovery points. The 1% fund and the shares of provinces off the map stay with the nation.
- **Settlement** runs monthly in `public-finance`, before loans are serviced, on the taxes the
  collector booked in the month just closed. Rules live in `WorldState.revenueSharing`; the
  settlement period is the month.
- **The guarantee** pays a pledged loan's arrears out of the share once it reaches the borrower,
  booked as `debt-guarantee`. A pledged loan's spread is halved, and only a government paid a
  share may pledge.

Step 5's transfers were built on 2026-12-22:

- **An agreement is a record in `agreements`.** A party proposes a monthly transfer for 1 to
  360 months, as payer or payee. `public-finance` pays each active one in id order before
  servicing loans, under the `transfer` reason. A payer short of money pays what it has, and
  the rest is recorded as `shortfall`. The agreement ends after its last month or when either
  party terminates it.
- **A simulated counterparty answers at once.** As payee it accepts (`receives-funds`). As
  payer it accepts only when last month's budget, financing aside, left a surplus of at least
  the monthly amount (`surplus-covers` or `no-surplus`, with the measured surplus). A
  counterparty the player controls, as in sandbox, waits for `respond-agreement`.
- **Service contracts come later.** They need ADR-032's utility links.

A municipal property tax, like Buenos Aires' ABL, was built on 2026-12-22, as the user approved,
with rates by social class like SimCity's $ to $$$$$:

- **Five bands are five tax kinds**, `property1` to `property5`, levied on homes' rental value:
  each occupied home at list rent, owners' homes included. `propertyTax` is `levied` in new
  games, where the city levies all five (in `local` assignment the player's government levies
  them with every other tax), and `none` in saves from before it, whose governments hold rates
  of 0.
- **The tax follows the family** (`CLASS_BAND`): extreme lower and lower pay in $, working and
  lower middle in $$, middle in $$$, upper middle in $$$$, the new rich and old money in $$$$$.
  Each family pays its band's rate on its share of its home's rental value. A band's rate weighs
  only on its classes, so pushing one too far prices those families out.
- **Defaults rise with the band**: 3%, 5%, 7%, 9% and 12% a month of rental value.
  Most families sit in $$, so a young city collects about 4.6% of rental value on average,
  rising as richer families arrive.
- **A town starts paying at 1,000 residents** and pays the full rates from 3,000, evenly in
  between (`propertyPhase`), so a new town's first years grow as they did before the tax.
- **The general control** is `set-tax-rate` with `tax: "property"`. It moves the bands' mean to
  the rate and keeps their spread, as one bill. A band moves alone with its own kind.
- **Occupants pay it** each month from the households' account, booked per band as
  `property-tax-1` to `property-tax-5`. It is a line of its own in a household's budget
  (`propertyTax`, on `rentalValue`), so it weighs in moving decisions, affordability
  (`rentBurden` adds the class's rate to its rent share) and the income residents judge the
  government by. Approval is city-wide, so a band's rise costs support in proportion to its
  families.
- **The opposition's tax bills take the city's taxes in turn**, one band at a time: a bill
  changes the levied tax its chamber legislated longest ago, and one tax bill per cooldown
  stands. A band bill's effect on households is the rate change on a resident's home, weighted
  by the families in that band.
