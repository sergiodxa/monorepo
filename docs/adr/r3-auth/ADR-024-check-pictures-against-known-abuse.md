# ADR-024: Pictures Are Checked Against Known Abuse Material Before Others See Them

## Status

**Accepted** - 2026-12-17. The check is off until Arachnid Shield gives an account.

## Background

Anyone with an account can upload a picture, and `/user/:username/avatar` shows it to everyone.

## Context

- Nothing here tells known child abuse material from any other picture.
- Cloudflare's scan looks at what its cache served, so it answers after people saw the picture.
- Arachnid Shield is free, needs an application, and knows only files found before
  ([ADR-237](../ADR-237-media-safety-package.md)).
- `cf deploy` refuses a declared secret that is not set, and removes one that is not declared.

## Decision

**A person's upload is checked by a job, and only they see it until then.** It is stored apart from the
picture everyone sees, with the file as it arrived, which is what the service is sent. Others keep
seeing the picture before it. The form never waits for the service.

**A match is deleted and its owner is told that it cannot be used.** The log gets `picture.matched` with
the digest and the category. The account is not touched.

**A check nobody could make leaves the picture waiting.** The queue tries again within minutes, and a
daily run asks again for every one left.

**A logo is checked while its form is saved**, since only administrators add them, and the GitHub copy in
the job that makes it. Neither is stored when it matches or cannot be checked.

**It is off in production until it is wanted.** A deploy requires every secret the config declares and
deletes the others, so the two secrets are declared for local builds only. Turning the check on means
declaring them for production and setting both.

## Consequences

- While Arachnid Shield is down, a new picture stays visible to its owner only.
- The file as it was sent is kept until the check ends, in a bucket nothing public reads that key from.
- Uploaded pictures are sent to the Canadian Centre for Child Protection, which a privacy policy has
  to say.
- A large photo is shrunk in the browser first, so it can match by its look and not by its exact bytes.
- A new picture is in no database. Removing a picture by hand stays with administrators.
- Pictures stored while the check was off are not checked later.
- Nobody is notified of a match, and reporting one is done by hand.

## Alternatives Considered

### Checking while the form is saved

Rejected for people's pictures, after building it: everyone waited for another company's answer, and its
outage refused every upload.

### Letting a picture through when the service is down

Rejected: an outage would be the moment to upload. A picture can wait.

### Closing the account on a match

Rejected for now: a near match can be wrong, and a person should look first.
