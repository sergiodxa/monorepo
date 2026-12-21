# ADR-028: An Audit Log That Never Blocks an Action

## Status

**Accepted** - 2026-12-21

## Background

An admin could see today's sessions and daily totals, but not who did what: who changed a role, which
app a person opened, or where a refused sign-in came from.

## Context

- People sign in here for every app, so nothing extra may slow a sign-in or make one fail.
- Accounts can be deleted, and a deleted person must not live on in a log.
- D1 commits each statement on its own, so an action and its entry cannot be saved together.

## Decision

**Every action is one row in `audit_events`**: what happened, who did it (a person, an admin, a
command, this server or a stranger), whom and which app it was about, the IP address, the browser and
the request's trace id. Page views and background token renewals are not recorded.

**The entry is saved in the background, after the action.** A failed save is logged as
`audit.not_saved` and nobody notices. Jobs and commands wait for the save, since nobody waits for
them, and a failure there is only logged too.

**Rows hold ids, and names are looked up when the page is shown.** Details name the fields that
changed, never their values, and never a secret.

**An account that is deleted keeps its rows without its IP addresses and browsers.** The page shows
"[deleted]" where the name was, with the account number on hover. An app's name is kept in the entry of its deletion,
since an app is not a person.

**Entries are kept for 90 days**, removed by the daily job. A person's download includes theirs.

**One page serves three addresses**: everything, one user's entries and one app's. The last two are the
first with a filter already set.

**A test reads the route map** and fails when a route that changes something records nothing and is not
on a list of exceptions with a reason.

## Consequences

- An entry can be missing when its save fails, so the log helps an admin find out what happened and is
  not proof that something did not.
- Changes made directly in the database are not recorded.
- Entries say an email address changed, not from what to what.

## Alternatives Considered

### Saving the entry before the action goes on

Rejected: every sign-in would wait for one more write, and a problem with the log would lock people out.

### Keeping names in each entry

Rejected: a deleted person's name would stay for up to 90 days, and a renamed one would show the old name.

### Using the server logs

Rejected: they are kept for days, hold no link to a person's page, and an admin cannot filter them by app.
