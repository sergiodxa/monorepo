# ADR-019: Tell Password Managers What Changed

## Status

**Accepted** - 2026-12-17

## Background

Password managers hold a copy of what a person signs in with. A passkey removed in r3-auth was still
offered by the manager that kept it, and a manager that found a weak password had nowhere to send its
owner, because the only way to change one was the emailed reset link.

## Context

- No standard lets a manager tell a site that it deleted a passkey. The WebAuthn signal methods go the
  other way: a page tells the browser, and the browser tells the manager.
- They are sent by script, answer nothing about the outcome, and reach only the manager on the device
  that has the page open. Not every browser has them.
- `signalAllAcceptedCredentials` hides every passkey of that person it is not given.
- `signalUnknownCredential` names a passkey the server does not hold, which says why a sign-in was
  refused. r3-auth otherwise shows one sentence for every refused passkey.
- Two well-known addresses exist for managers to open: `change-password` and `passkey-endpoints`.

## Decision

**Pages send what is true now, every time they load.** The passkeys page sends the full list and the
profile sends the current name, whether or not something just changed. Each device then catches up
when its owner next opens the page there, and not only the one where the change was made.

**The list leaves out suspended passkeys.** A suspended one never signs anyone in again, so offering
it only leads to a refusal. An account with none sends an empty list, which hides the last one
removed.

**The browser is told when a passkey is unknown; the person is not.** It is told only about the id it
just sent, against a fresh challenge. An id is random and never shown, so learning that one is not
here helps nobody find one that is. The sentence on the page stays the same.

**Changing a password asks for the current one**, and for the second step when the account has it on.
It ends every other session and keeps the one that made the change, unlike the reset link, which
ends them all: here the person proved both the session and the password.

**Someone without a password is sent the reset link**, which proves the inbox before the account
gains another way in.

## Consequences

- A manager on a device that never opens these pages keeps its old copy until a sign-in with it fails.
- A passkey deleted only in the manager stays on the account until its owner removes it there too.
- Leaving a working passkey out of the list hides it, so the list is built in one place.

## Alternatives Considered

- **Signal only after a change.** Rejected, since other devices would never hear of it.
- **Show that the passkey is unknown.** Rejected, since the person can do nothing more with it than
  with the sentence they already get.
- **Let someone signed in create a first password with nothing else.** Rejected, since a session left
  open would be enough to add a lasting way in.

## References

- [Web Authentication Level 3: Signal methods](https://www.w3.org/TR/webauthn-3/#sctn-signal-methods)
- [A Well-Known URL for Changing Passwords](https://w3c.github.io/webappsec-change-password-url/)
- [A Well-Known URL for Relying Party Passkey Endpoints](https://www.w3.org/TR/passkey-endpoints/)
