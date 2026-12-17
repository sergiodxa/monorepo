# ADR-013: Host App Logos

## Status

**Accepted** - 2026-12-16

## Background

A client's logo was an address typed by an administrator, so every app needed its logo hosted
somewhere first, and the sign-in page broke when that place moved it. Profile pictures are already
hosted here ([ADR-012](./ADR-012-host-profile-pictures.md)).

## Decision

1. **Administrators upload a logo on the client forms**, as PNG, JPEG or WebP of up to 5 MB and
   6 megapixels. The checks are those of a profile picture; only the byte limit is larger, since
   few people can send one.
2. **A logo is kept whole.** It is fitted inside 512 pixels with its proportions and transparency,
   where a person's picture is cut to a square. Pages show it whole inside their square too.
3. **It is encoded as a lossless WebP**, so edges and flat colors stay exact. One that would pass
   128 KB is a photo in practice and is encoded at quality 90, because every sign-in loads it.
4. **Logos share the `auth-avatars` bucket** under `logos/<client id>`, a key that never changes. A
   replacement overwrites the file, and removing the logo or the client deletes it.
5. **A client has an upload or an address, never both.** An upload clears `clients.logo_url`, and a
   typed address clears `clients.logo_uploaded_at` and deletes the file. One function turns the two
   columns into the address every page shows.
6. **`/client/:clientId/logo` is public** and cached for five minutes, as a person's picture is. An
   app without a logo answers `404`, and this server's pages show its initial.

## Alternatives

- **A second bucket**: one more thing to create before a deploy, for the same kind of public file.
- **SVG uploads**: the sharpest logos, but a document that can hold scripts and needs a sanitizer.
- **Cutting logos square**: it would cut the name out of most wide logos.

## Consequences

- The bucket's name says avatars while it also holds logos.
- An SVG logo still has to be hosted elsewhere and given by its address.
