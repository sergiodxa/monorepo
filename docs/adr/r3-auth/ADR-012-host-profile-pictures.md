# ADR-012: Host Profile Pictures

## Status

**Accepted** - 2026-12-16

## Background

An account's picture was an address typed into a text field, or the one GitHub gave at sign-up.
People had to host the file somewhere else, it could disappear or change without them, and every
app that showed it sent its readers to that other site. Accounts without one sent apps no picture.

## Decision

1. **Pictures live in their own R2 bucket**, `auth-avatars`, apart from the one holding the signing
   keys. Each account has one object under a key that never changes, so a replacement overwrites it.
2. **`subjects.avatar_uploaded_at` says the picture is hosted here.** `subjects.avatar` keeps only
   the address of a picture hosted elsewhere, which works until the person uploads or removes one.
3. **The address is `/user/:username/avatar`**, public and cached for five minutes. One function
   decides every account's address, and adds the upload time to it, so a new picture is seen at once.
4. **Everyone has a picture.** An account without one gets an SVG of its initials on a color taken
   from its id, so `picture` is always present in UserInfo, ID tokens and the API.
5. **An upload is never stored as it came.** Its type is read from its content, its size in bytes
   and pixels is checked before decoding, and it is drawn again as a 512-pixel WebP, which drops
   location data and anything else in the file. The limits are 1 MB and 6 megapixels; decoding a
   6-megapixel photo takes about 75 MB of a Worker's 128 MB.
6. **The browser makes larger photos smaller before sending them**, since most phones exceed
   both limits. Without script those photos are refused with an explanation.
7. **The camera is used inside the page**, on computers and phones alike, and its photo is sent as
   a chosen file is. Every page allows the camera to this origin, since the page a person arrived
   on sets that policy for those they navigate to without a reload. The browser still asks them.
8. **A new GitHub account's picture is copied by a background job**, from
   `avatars.githubusercontent.com` only. The bucket and the row both take the copy only while the
   person has not chosen a picture, and a failure leaves GitHub's address in place.

## Alternatives

- **Cloudflare Images**: a paid service and another API for one small square per person.
- **A new key per upload**: addresses that never change content, at the cost of deleting the old
  object and of leaving it behind when that fails.
- **Storing the hosted address in `subjects.avatar`**: it would go stale with every username.

## Consequences

- The `auth-avatars` bucket must exist before the first deploy.
- Changing a username changes the picture's address, and the old one answers `404`. Apps that
  stored it see the new one at the next sign-in.
- An app that limits where its images come from has to allow this server's host.
- An app that read a missing `picture` as "no picture" now gets the initials.
