# ADR-015: Ask Once before Opening a New App

## Status

**Accepted** - 2026-12-17

## Background

Someone signed in to one app could open another and land inside it at once, with an account already
made there. Nothing on the way named the app, so a person following a link to the blog could end up
with an Uptime account without noticing either name.

## Decision

1. **The first time a signed-in person opens an app, a page names the app and the account** and waits
   for "Continue". It is asked once per person and app, which the `grants` row records. Removing the
   app's access from the account area makes it ask again.
2. **It is only for people who arrive signed in.** Whoever types an address, a password or a code for an
   app already saw that app named on those pages.
3. **It says "Continue", never "authorize"**, and lists no permissions. Every app here belongs to the
   same owner and asks for the same profile, so a list would warn about a choice nobody has.
4. **The way out is another account**, which signs in again for the same app.
5. **The answer names the app it is about.** An answer for an app that is no longer the one waiting, as
   after a second tab asked for another, stores nothing and shows the page for the current one.
6. **The answer runs the app's request again from the start**, so the second step and the age of the
   sign-in are checked as for any other.
7. **`prompt=none` gets `interaction_required`** while the page is still to be shown.

## Alternatives

- **Asking on every visit**: one click more each time, for a question already answered.
- **A permission screen for every app**: it would be needed for apps that belong to someone else, which
  this server does not register yet.

## Consequences

- People who used an app before this keep going straight in, since their grant exists.
- An app registered for a third party needs a screen that says what it can read.
