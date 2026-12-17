# ADR-020: AI Tools Connect to One App at a Time

## Status

**Accepted** - 2026-12-17

## Background

Uptime and Reader answer AI tools over MCP, and each makes people copy an API key into the tool. People
should be able to connect a tool by signing in and saying yes.

## Context

- The [Model Context Protocol](https://modelcontextprotocol.io/specification/latest/basic/authorization/client-registration)
  has a client register beforehand, or publish a Client ID Metadata Document and use its address as its
  `client_id`. Dynamic Client Registration is deprecated since the 2026-07-28 version.
- MCP requires `resource` (RFC 8707) on every request, and an app may accept only tokens issued for it.
- Nobody reviews these tools. The name a tool gives itself proves nothing; only its address does.
- A tool on someone's computer answers on `localhost`, so any program there can claim to be it.
- RFC 8414 §3.3 makes a client refuse metadata whose `issuer` differs from the address it asked. This
  server's issuer has no scheme, and its apps compare that exact string.

## Decision

**One token, one app.** A tool asks for one app's MCP address and gets a token with that address as its
audience. Connecting a second app asks again. A token for every app would let each app use it on the
others.

**Tools are known by their document.** `client_id` is the https address of a metadata document, read
with the rules of `@sdxc/well-known`: no redirects, public addresses only, 5 KB, 5 seconds. It is kept
for as long as its own cache headers say, between 5 minutes and a day. Tools never become rows in
`clients`, which stays the list of apps an administrator registered. They authenticate with PKCE (S256)
alone, so a document that asks for a key-based method is refused.

**The person is asked every time.** The page shows the tool's name with the host of its address, the
app, the account, and where the answer goes. A tool answering on the person's own computer gets a
warning, since nothing proves which program is listening. Permissions that
change nothing come with saying yes; each one that does needs a checkbox the person ticks.

**Each app lists its own permissions.** They belong to the app, and are asked about only when something else uses the app for a person. Signing in to the app itself never shows them, since the app acts as the person and needs all of them. An administrator adds them to the client, with the name the app reads in the token, the words people read, and whether it makes changes. An app that lists none offers two: `view` and `change`. The words live here because an app's own metadata carries only names. A permission removed from an app is gone from the next token.

**The app's own sign-in rules apply to connecting.** An app that requires two steps or a recent sign-in
gets them before the page is shown. They do not apply to renewals: a connection lasts until it goes
unused for 30 days or the person ends it.

**Tokens are short and refresh tokens rotate.** An access token lasts 15 minutes, which is the longest a
disconnected tool keeps working. Each renewal replaces the refresh token, and one used again after a
minute ends the connection, since two parties hold it.

**These tokens have their own issuer.** `/.well-known/oauth-authorization-server` now names
`https://auth.sergiodxa.com`, and so do the tokens and answers that tools get. OpenID Connect discovery
and every app sign-in keep the issuer without a scheme. Auth's own endpoints refuse these tokens.

**The person can see and end it.** Connecting sends an email. Connections are listed under Apps, and end
with the app's access, with a password change or reset, and when an administrator ends every session.

## Consequences

- An app accepts tools after it sets its MCP address here, publishes Protected Resource Metadata and
  verifies tokens with `@sdxc/auth`. None does yet.
- A tool that supports neither metadata documents nor an API key cannot connect.
- Anyone reading `/.well-known/oauth-authorization-server` sees a different issuer from the one in
  `/.well-known/openid-configuration`. Our apps read the second.
- A tool that loses the answer to a renewal has to be connected again.

## Alternatives Considered

### One token for every app the person picks

Rejected. MCP forbids an app from accepting a token meant for another, and one leaking app would open
the rest.

### Dynamic Client Registration

Rejected. It is deprecated, and it lets anyone write rows into this server's database.

### A scheme in the issuer everywhere

Deferred. Every app would have to change in the same release.

### Remembering the answer

Rejected. A tool on `localhost` cannot be told from another program claiming its address, and asking
costs one click per connection.
