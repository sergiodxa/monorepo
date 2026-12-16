# ADR-004: Several Redirect and Logout URIs per Client

## Status

**Accepted** - 2026-12-16

## Background

A client had one `redirect_uri` and one `logout_uri`, so an app running in production and on
localhost needed two registrations, with two ids, two secrets and two separate consents.

## Decision

1. **A client has a main address of each kind plus a list of additional ones**:
   `redirect_uri` and `logout_uri` stay, and `additional_redirect_uris` and
   `additional_logout_uris` hold JSON arrays. `redirectUrisOf` and `logoutUrisOf` join them.
2. **Every address is matched exactly**, whichever list it is in.
3. **An authorization code stores the redirect URI it was sent to**, and redeeming it must
   name that one. Checking the registration alone would let a code sent to one address be
   redeemed as if it had gone to another (RFC 6749 §4.1.3).
4. **A redirect URI belongs to one client.** The model checks every list before a write; the
   unique index on the main column stays.

## Alternatives

- **A table of addresses**: an edit would take several statements, and neither Cloudflare
  adapter has transactions, so a failure could leave a client with no address.
- **Replacing both columns with arrays**: the code running while the migration applies still
  reads the old columns, so sign-in would fail until the deploy finished.

## Consequences

- Existing registrations work unchanged; the migration only adds two columns.
- A code issued by the previous version lacks its redirect URI, so a sign-in in progress
  during the deploy has to start again.
- Finding the client behind a logout URI reads every registration. There are a handful.
