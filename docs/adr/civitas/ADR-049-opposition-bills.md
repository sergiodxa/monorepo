# ADR-049: Opposition Bills

## Status

**Accepted** - 2026-12-22

## Background

The city legislature ([ADR-029](./ADR-029-institutions-as-configurable-mechanisms.md)) only
votes the player's bills. The user wants the opposition to act too. When the city is in the red
or close to it, the opposition should propose and pass changes against the player, such as
raising a tax, and undoing one should take another vote.

## Context

- **The legislature** votes bills at a weekly session. In Buenos Aires the governing bloc holds
  24 of 60 seats, the moderate opposition 20, and the hard opposition 16. An opposition bloc
  supports the executive's bills once approval reaches its threshold (50% and 65%). In a fiscal
  emergency, the moderate opposition backs the executive's tax and borrowing bills.
- **Elections** renew half the seats every two years by approval, so the opposition can grow
  past two thirds.
- **Approval** is recomputed every month from outcomes against expectations, and is saved with
  its components.
- **The rule-based budget** of simulated governments moves a levied tax by `RATE_STEP`
  (half a point) at a time.

## Decision

### Proposals

An opposition bloc proposes a bill for the chamber's government when a trigger holds. Each
chamber has at most one opposition bill in progress at a time. Every proposal is a change of one
step to a tax the government levies, and never takes the rate below zero or above `MAX_TAX_RATE`.

| Trigger     | Backed by                         | Holds when                                                                                                                                                   | Proposes                                |
| ----------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| `deficit`   | the moderate bloc: sound accounts | the last two month-closes in a row took in less than they paid out on the running budget, and reserves cover under 12 months of running spending             | raise the first levied tax by 0.5 point |
| `unpopular` | the hard bloc: popular measures   | approval is under 40%, last month's running budget ended in surplus, reserves cover at least 12 months of running spending, and there is no fiscal emergency | cut the first levied tax by 0.5 point   |

A bloc's leaning is scenario data: `proposes: "deficit" | "unpopular"`. A cut is never proposed
while the city is in deficit or in a fiscal emergency, so the two blocs never push a struggling
city deeper.

The running budget leaves out financing (loans, repayments, founding reserves) and paying for
assets (construction, renovation, earthworks, surveys), so a city investing from a healthy
surplus is never pressed. Investing down to low reserves still counts, through the reserve test.
Each government's running budget, capital spending, reserves and run of deficit closes are
recorded as each month closes (`governance.fiscal`), and both triggers read that record.

The fiscal emergency that moves the moderate bloc to back the executive's tax and loan bills
reads the same record. A treasury enters it with reserves under 3 months of running spending,
and leaves only above 4, so it does not flicker around the line. A running surplus that would
rebuild the 3 months within a year keeps the treasury out of it.

Failing-service demands, which would fund clinics, schools or maintenance, wait until those
services have spending lines that a bill can set.

### Notice and withdrawal

A proposal is announced at least a month ahead. It is voted at the first session after 30 days.
The bill carries:

- **its sponsor**, the bloc that proposed it;
- **its trigger**, with the figures measured and the threshold they crossed;
- **its expected effect**: the monthly revenue change, estimated from last month's receipts of
  that tax, and the change in a resident household's disposable income;
- **its vote date**.

At every session before the vote, the trigger is checked again. If it no longer holds, the bill
is withdrawn with the reason `resolved`. It is also withdrawn, as `countered`, when the player
sends their own bill on the same tax.

### Votes

On an opposition bill, the sponsor votes yes and the governing bloc votes no. Every other
opposition bloc votes yes while the government's approval is under its threshold. A simple
majority carries it. In Buenos Aires at 50% approval, a deficit bill gets 36 votes to 24 and
passes. At 70% approval it gets 20 to 40 and fails.

### Veto and override

A passed opposition bill takes effect at the next session unless the player vetoes it before
then with `veto-bill`. A veto costs the government 3 points of approval, fading evenly over 12
months. The approval record shows it as `vetoPenalty`. A vetoed bill is voted again at the next
session, and overriding the veto needs two thirds of the seats (40 of 60). Today's opposition
holds 36, so a veto holds until an election gives it four more.

### Undoing and cooldown

The player undoes an enacted opposition change with an ordinary bill. No opposition bill on the
same tax is proposed for 12 months after the last one on it was decided, whatever the outcome.

### Setting

`opposition: "proposes" | "silent"`, chosen per game. Every preset starts `silent` until the
page shows opposition bills and offers the veto; realistic then turns to `proposes`, and relaxed
and sandbox stay `silent`. Every save from before the setting is `silent`. Proposals need
`legislature: "bills"`.

## Consequences

- A well-run city, in surplus with a year of reserves, sees none. A city in the red sees a tax
  rise announced at the next session and voted a month later, unless it fixes its accounts.
- The player always has a response: fix the cause, counter with their own tax bill, veto, or
  repeal later with an ordinary bill.
- Elections matter more: losing four seats makes the opposition veto-proof.
- A city that ignores every bill can still recover. The opposition only raises taxes when the
  city is short, and the fiscal-emergency rule still passes the player's own tax and loan bills.
