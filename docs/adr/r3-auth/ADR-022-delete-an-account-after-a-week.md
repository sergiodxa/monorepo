# ADR-022: Delete an Account After a Week, Then Tell Its Apps

## Status

**Accepted** - 2026-12-17

## Background

Only an administrator could delete an account, at once, and no app learned of it. The apps kept what
they had about a person who no longer existed here.

## Context

- Deleting cannot be undone, and someone who takes over an account can ask for it too.
- A person signs in to several apps with one account. What they lose is mostly in those apps.
- Apps are deployed on their own schedule, so one may be down when an account goes.
- Plans are sold by the apps and billed by the payment platform, which knows nothing about accounts
  here. One that renews would go on charging someone who can no longer open what they pay for.
- OpenID's RISC profile defines an event for exactly this, "account purged".

## Decision

**The account waits 7 days.** The person is signed out everywhere at once and gets an email. Signing in
during the wait, with any way in they had, asks whether to keep the account. Nothing is signed in until
they answer. Undoing a change of address keeps the account too, so someone who took it over cannot
delete it from under its owner.

**The page lists every app the person used**, each saying whether it will be asked to delete what it
has. It needs a sign-in made minutes ago, and the second step when the account has it on.

**A plan that renews is cancelled first.** The page says there is one and leads to Billing, the payment
platform's own page, instead of offering the button. When the platform does not answer, the account is
not deleted either.

**Each app gets a signed RISC event, sent until it accepts it.** It is sent to
`/.well-known/security-events` on the app's own host unless its client names another address. The notice is stored before anything is deleted, because the grants that say whom to tell go
with the account. It is tried for 30 days.

**The event cannot pass for a sign-in.** It has no `sub` and no `exp`, names the person in `sub_id` and
carries its own `typ`, as RFC 8417 asks.

**An administrator's deletion skips the wait** and sends the same events.

## Consequences

- The address and the username stay taken during the wait, and are free after it.
- `security_events` keeps the id of a deleted account until its apps confirm, for 30 days at most.
- An app that does not listen keeps its data. The person is told so before they decide.
- Deletion runs once a day, so an account goes up to a day after its week is over.
- The payment platform keeps the customer and its invoices.

- That path is our own convention. OpenID's Shared Signals only has a well-known address for the
  sender, and has receivers register theirs.
- Before saying that an app will be asked, the page sends it an empty token. RFC 8935 has a receiver
  answer `400` to it, which no missing page does.

## Alternatives Considered

### Deleting at once

Rejected: a mistake, or someone else at an open browser, would cost everything with no way back.

### Asking apps through an API of ours

Rejected: a standard event can be checked with libraries that exist, and other providers send it.

### Cancelling the plan for the person

Rejected: whether to lose the rest of a paid period is their choice, and Billing shows what it means.

### Listing and cancelling plans on the page

Rejected after building it: the page waited for several answers from the platform to show what its own
page shows better.
