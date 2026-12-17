# ADR-005: One Sign-In Flow, with Optional Passwords

## Status

**Accepted** - 2026-12-16

## Background

Creating an account with a password took a separate form with four fields, reached only with
`prompt=create`. It created the account without proving the address, and the normal sign-in page
never asked an existing account for its password.
[ADR-235](../ADR-235-grow-r3-auth-with-passkeys-and-email-codes.md) planned to remove passwords.

## Decision

1. **One entry for everyone.** A person gives an email address, uses a passkey, or continues with a
   provider. The server finds the account or creates it; `prompt=create` shows the same page.
2. **Passwords stay, as an option.** An address whose account has a password is asked for it, and
   can always ask for a code instead. Any other address is mailed a code.
3. **A password is created only after the address is proved.** The step after a code or a provider
   offers a passkey or a password. An account whose address is unproved is offered only the
   passkey, and an existing password changes only through a reset. After a provider's sign-in, an
   emailed code comes before the password
   ([ADR-009](./ADR-009-trust-an-address-github-verified.md)).
4. **A new account is then asked for a name and username**, both optional. The neutral
   username the account was created with, such as `user-7f3a9c`, is the field's placeholder, and a
   blank field keeps it. A provider that supplies both
   skips this step, unless its username is already taken and the account was created under another.
5. **The relying party is answered last.** The proved sign-in waits in the browser's session for up
   to ten minutes a step, and a new authorization request drops it.

## Consequences

- Giving an address shows whether its account has a password. The per-IP sign-in budget limits how
  many addresses one caller can try. An address with no password reads the same as an unknown one.
- Every new account has a proved address, by an emailed code or on GitHub's word
  ([ADR-009](./ADR-009-trust-an-address-github-verified.md)).
- An account exists once its code is accepted, so a person who closes the tab during the optional
  steps signs in normally next time.
- Two-step verification can be added as one more held step, before the name.
