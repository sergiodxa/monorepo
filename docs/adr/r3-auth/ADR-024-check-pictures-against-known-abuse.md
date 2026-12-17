# ADR-024: Pictures Are Checked Against Known Abuse Material Before They Are Stored

## Status

**Accepted** - 2026-12-17. The check is off until Arachnid Shield gives an account.

## Background

Anyone with an account can upload a picture, and `/user/:username/avatar` shows it to everyone.

## Context

- Nothing here tells known child abuse material from any other picture.
- Cloudflare's scan looks at what its cache served, so it answers after people saw the picture.
- Arachnid Shield is free, needs an application, and knows only files found before
  ([ADR-237](../ADR-237-media-safety-package.md)).
- `cf deploy` refuses a declared secret that is not set, so credentials cannot be declared early.

## Decision

**Every picture and logo is checked before it is stored**, uploads and the GitHub copy alike, once the
file is known to be a picture. The bytes are sent as they arrived.

**A match is refused with "That picture cannot be used."** The log gets `picture.matched` with the
digest and the category. The picture is not kept, and the account is not touched.

**A check nobody could make refuses too**, and asks to try again. The GitHub copy is retried by its
queue, and the account keeps GitHub's address meanwhile.

**One constant turns it on.** `PICTURE_CHECK` in `cloudflare.config.ts` declares the two secrets, and the
code checks pictures when both have a value.

## Consequences

- While Arachnid Shield is down, nobody can change their picture. Everything else on the form can be
  saved without one.
- Uploaded pictures are sent to the Canadian Centre for Child Protection, which a privacy policy has
  to say.
- A large photo is shrunk in the browser first, so it can match by its look and not by its exact bytes.
- A new picture is in no database. Removing a picture by hand stays with administrators.
- Pictures stored while the check was off are not checked later.
- Nobody is notified of a match, and reporting one is done by hand.

## Alternatives Considered

### Storing first and checking later

Rejected: the picture would be public until the check ran.

### Letting a picture through when the service is down

Rejected: an outage would be the moment to upload. A picture can wait.

### Closing the account on a match

Rejected for now: a near match can be wrong, and a person should look first.
