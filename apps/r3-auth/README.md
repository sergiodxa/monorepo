# r3-auth

OAuth 2.0 Authorization Server and OpenID Connect Provider: it authenticates people with
a GitHub account, a passkey, a one-time code mailed to their address, or an email and
password, and issues the ID, access and refresh tokens every other app signs in with.

Production URL: https://auth.sergiodxa.com, served by the `auth` worker.

It is a Remix v3 app (fetch-router + `remix/component`). The contracts relying parties depend
on are in [AGENTS.md](./AGENTS.md#frozen-contracts), and their history in
[docs/adr/r3-auth/ADR-001](../../docs/adr/r3-auth/ADR-001-port-auth-to-remix-v3.md).

## Start

```sh
bun install
sdxc run typegen
sdxc run db migrate
bun dev
```

In a fresh clone, copy `.env.example` to `.dev.vars` first. The dev server answers at
http://localhost:3002. Run `sdxc run typegen` again whenever you change a binding in
`cloudflare.config.ts`.

## Everyday commands

```sh
sdxc make controller account/devices       # a page, mapped in routes/web.ts
sdxc make migration add-subject-locale     # then: sdxc run db migrate
sdxc make model passkey                    # then: ctx.models.passkey
sdxc make job sessions/notify --cron "0 8 * * *"
sdxc make email welcome
sdxc make command clients/rotate           # then: sdxc run clients rotate

sdxc run about                             # the app's name and the versions it runs on
sdxc run db console                        # SQL prompt over the local database
sdxc run emails preview verifyEmail        # print an email from its preview(); /_emails in bun dev
sdxc run admins grant ada@example.com      # let somebody open /admin, such as the first admin
sdxc run clients create --name Reader --redirect-uri https://reader.example.com/auth/callback
```

The last two change the local database. Add `--remote` to change production, with the Cloudflare
account `cf` is signed in to.

`sdxc` is the `@sdxc/kit` command line, installed with the project. Checks and tests run
from the repo root: `bun check`, and `bun run test` or `vp test run --project r3-auth` for
this app only.

## Cloudflare Services

| Service      | Binding                   | Purpose                                                                                                                                                                                  |
| ------------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1 Database  | `DB`                      | Subjects, credentials, connections, sessions, clients and grants                                                                                                                         |
| KV           | `KV`                      | Browser sessions, authorization codes, and the API's client/subject caches                                                                                                               |
| R2           | `R2`                      | The ES256 signing key pair behind every issued token and the JWKS                                                                                                                        |
| R2           | `AVATARS`                 | Profile pictures and app logos uploaded here, one object per owner                                                                                                                       |
| Queue        | `QUEUE`                   | Enqueues the expired-session sweep and every email this worker consumes                                                                                                                  |
| Queue        | `DLQ`                     | Dead-letter queue for jobs that spent their three deliveries                                                                                                                             |
| Secrets      | `POLAR_ACCESS_TOKEN`      | Secrets Store token for mirroring a new subject into Polar                                                                                                                               |
| Email        | `EMAIL`                   | Every transactional message, including the new-sign-in notice                                                                                                                            |
| Rate limiter | `TOKEN_RATE_LIMITER`      | `/oauth/token`, 20 requests / 60s                                                                                                                                                        |
| Rate limiter | `INTROSPECT_RATE_LIMITER` | `/oauth/introspect`, 100 requests / 60s                                                                                                                                                  |
| Rate limiter | `REVOKE_RATE_LIMITER`     | `/oauth/revoke`, 50 requests / 60s                                                                                                                                                       |
| Rate limiter | `AUTHORIZE_RATE_LIMITER`  | `GET /authorize`, 30 requests / 60s                                                                                                                                                      |
| Rate limiter | `USERNAME_RATE_LIMITER`   | `/usernames/availability`, 60 requests / 60s                                                                                                                                             |
| Rate limiter | `LOGIN_RATE_LIMITER`      | `POST /authorize/*`, `/auth/*`, `/account/password`, `/account/email`, `/account/delete`, `/account/download`, `/account/backup-email`, `/recover*` and `/email/undo`, 10 requests / 60s |

Observability is enabled. `nodejs_compat` is on, because the JWT and billing dependencies
reach for Node built-ins.

The worker owns the `auth` queue's single consumer slot and the daily cron that feeds it:
the cron enqueues the expired-session sweep, the two-step reset and recovery reminders and the deletion of accounts whose wait is over at midnight UTC, `ctx.email.queue()` enqueues
each email, `QUEUE` publishes both, and the `queue` handler in `bootstrap/worker.ts` answers
them. A message that spends its three deliveries lands in `auth-dlq`, which this worker also consumes so the body is recorded and
acked; `DLQ` writes an unreadable body there directly.

A completed sweep pings its Uptime cron monitor. A ping that fails leaves the sweep done and
degrades its log record with `uptime.ping_failed`, whose `code` is `refused`, `unreachable` or
`unconfigured`.

### Email

`EMAIL` is declared as a bare `bindings.sendEmail()`, because every message goes to a subject's
own address, so the recipient set is the `subjects` table and cannot be enumerated in
configuration. The narrower forms (`destination_address`, `allowed_destination_addresses`,
`allowed_sender_addresses`) would each turn an ordinary send into a refusal at send time.

`bun dev` prints each message in its own output and delivers nothing, so that is where a local
sign-in code, reset link or verification link is read. The links name the production host; open
them on `http://localhost:3002` instead.

Every email is declared in `app/emails/index.ts` with the schema of its props, rendered by one
template per file beside it, and mapped onto the registry in `app/initializers/mail.ts`. A
request sends through `ctx.email`, published by `@sdxc/mail`'s middleware in
`app/initializers/router.tsx` over the transport in `app/initializers/mail-transport.ts`:
`await ctx.email.queue(emails.verifyEmail, { to, props })`. That hands the delivery to the
`email` job in `app/jobs/email.ts`, which sends it through the same registry and sender with
the queue's three deliveries, so a provider outage delays a message instead of losing it and
a failed send cannot change what the person sees. The command line shares the registry and
prints each message to stderr.

The sender identity lives in `app/emails/sender.ts`:
`Auth <no-reply@auth.sergiodxa.com>`, replies to `hello@sergiodxa.com`. It is **not** an
environment variable — a `From` that can differ per environment is a `From` that can be
wrong in production without anything failing — so there is no new var or secret to set. The
domain has to stay a verified sender, with SPF, DKIM and DMARC in place, before the first
real delivery.

Copy is in `resources/locales/en.ts` under `emails`, subject lines included, and every message is
written inside the shared card in `app/emails/layout.tsx`.

### Cron Triggers

| Schedule    | Purpose                                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| `0 0 * * *` | Enqueues `remindTwoStepResets`: warns owners of waiting resets, forgets closed ones                              |
| `0 0 * * *` | Enqueues `cleanExpiredSessions`: deletes the sessions and AI tools past their 30 days, and audit entries past 90 |

## Features

- **OAuth 2.0 Authorization Server** (RFC 6749): `authorization_code`, `refresh_token` and
  `client_credentials` grants, plus revocation (RFC 7009) and introspection (RFC 7662). A
  client introspects the tokens issued to it or naming it as audience; any other reads
  inactive.
- **OpenID Connect Provider** (Core 1.0): ID tokens, UserInfo, discovery, and the
  `query`, `fragment` and `form_post` response modes.
- **One sign-in page for everyone.** A person gives an email address, uses a passkey, or
  continues with GitHub (`remix/auth`). An address whose account has a password is asked for it,
  with a code by email one click away; any other address gets a 6-digit code, and the first code an
  unknown address enters creates its account. `/auth/:provider` accepts `github` and redirects
  anything else back to `/authorize`. A GitHub address that GitHub verified signs in to the account
  with that address and connects to it, with a notice by email. One GitHub did not verify, or one
  whose account nobody proved yet, takes a code sent to it first; another code is sent only after
  that one stops working.
- **Connected accounts**: from their account, a person connects and disconnects GitHub accounts
  whatever their address, several of them if they like. Providers are listed in
  `config/providers.ts`. An account with an authenticator app connects only from there. An admin can
  disconnect one from the person's page in the admin area, and the person is told by email.
- **Usernames** are lowercase letters, digits and single dashes, up to 80 characters. Capitals are
  saved in lowercase, and a name is taken whatever the capitals its holder uses. A name made from a
  GitHub account has its other characters turned into dashes. Someone who signs up by email is
  `user-` and six random characters, as both username and display name, until they pick a name, so
  nothing public comes from their address.
- **A dashboard for admins** lists what may need them (a waiting two-step reset, a passkey turned
  off, an authenticator locked by wrong codes, a secret its app no longer uses), new users,
  sign-ins and refusals over 30 days, and the apps most people use. Sign-ins are counted in
  `sign_in_days` as daily totals per method, with nothing about who signed in.
- **An audit log for admins** (`/admin/audit`) lists what people, admins, commands and this server
  did in the last 90 days: sign-ins, refusals and every change. It filters by person and by app, and
  each user and each app links to its own entries. What somebody did in one visit is one line that
  opens on its steps, or on the last 5 when it has more than 10, with a page of its own for all of
  them. A filter marks the steps it is about. Older visits load as the list is scrolled, 50 at a time. Entries are saved after the answer is sent, so a
  failed save never stops what somebody was doing; it is logged as `audit.not_saved`. Page views
  and background token renewals are left out. A deleted account shows as "[deleted]", with its account number on hover, and
  a person's download includes the entries about them.
- **Optional steps after signing in.** Someone with no passkey is offered one, or a password
  (hashed with scrypt through `@sdxc/crypto`), and a new account is then asked for a name and
  username. GitHub supplies both, so a sign-up from there is asked only when its username is
  already taken here. After a GitHub sign-in, a password takes a code from the inbox first. Every
  step can be passed over, which keeps the username the account was created with. The password form
  can suggest random words, generated in the browser, and after three refused passwords it offers emailed codes instead.
- **Changing the password** from the account takes the current one and the same checks as a first
  one, signs the person out everywhere else and mails a notice. Someone without a password gets a
  button that mails the link to create it. Password managers reach the page through
  `/.well-known/change-password`.
- **Changing the email address** takes a sign-in made minutes ago and a code sent to the new address.
  The old one gets a link that undoes it for 7 days, signs everyone out and removes every way in
  added since. Nobody else signs up with the old address until then.
- **A backup email** gets someone back in when they lose their main inbox, and never signs them in.
  A code sent to it at `/recover` starts a 3-day wait and warns the main address daily with a link
  that stops it. A code after the wait makes it the main address, signs everyone out and leaves two-step
  sign-in on. The earlier address can undo it for 7 days.
- **Deleting the account** lists the apps the person loses, takes a sign-in made minutes ago, signs
  out everywhere and waits 7 days. Signing in before then asks whether to keep it. Someone whose plan
  renews cancels it first. After that the daily `accounts.erase` job deletes everything here and
  each app with an **Account deletion URI** gets a signed event (see
  [Account Deletion Events](#account-deletion-events)).
- **Passkeys stay in step with password managers.** `/.well-known/passkey-endpoints` says where
  passkeys are added and managed. In browsers with the
  [WebAuthn signal methods](https://www.w3.org/TR/webauthn-3/#sctn-signal-methods), the passkeys
  page lists the ones that still work, so a removed one stops being offered, the profile gives the
  current name, and a sign-in with a passkey this server does not hold says to forget it.
- **Profile pictures**: uploaded at onboarding or on the profile as PNG, JPEG or WebP, up to 1 MB
  and 6 megapixels, and stored again as a square WebP of at most 512 pixels, which drops location
  data. The browser shrinks larger photos before sending them, and takes one with the device's
  camera where there is one. `/user/:username/avatar` serves the
  picture, redirects to one hosted elsewhere, or draws a gradient unique to the person, with
  the first letter of their name if they gave one, so every account has
  a `picture` claim. That address ends in `?v=` and the upload time, which a browser keeps for good;
  without it, or with an old one, the current picture is kept for five minutes. Cloudflare keeps a
  copy near its visitors and is told when a picture, name or username changes, so most requests
  never run the worker. The `avatars.import` job copies a new GitHub account's picture here.
- **Picture check**: every picture and logo can be compared with known child abuse material before
  others see it. It is off until there is an account for it; see [Picture check](#picture-check).
- **Bot check**: the signed-out forms that email an address somebody typed can ask Cloudflare Turnstile
  whether a person is there. It is off in production until its keys exist; see [Bot check](#bot-check).
- **Language and time zone**: chosen from fixed lists on the profile. A new account starts with the language its browser asks for and the time zone of its
  device. Both stay as they are while the person travels, and reach apps as the standard `locale`
  and `zoneinfo` claims, so an app that notices a difference can offer to change them.
- **App logos**: uploaded on the client forms in the same formats, up to 5 MB, and kept whole with
  their transparency, at most 512 pixels on the longest side. A logo hosted elsewhere is given by
  its URL instead. `/client/:clientId/logo` serves either one, from
  Cloudflare's copies as a picture is.
- **Two-step sign-in** for the apps that need it: a code from an authenticator app after any
  first step. An admin requires it per client, an app can ask for it at any moment (see
  [Asking for a second step](#asking-for-a-second-step)), and a person can set it up from their
  account before either does. Anyone without an authenticator sets one up on the way in. Ten
  recovery codes each work once; with neither, a code by email starts a reset that waits 3 days
  while its owner is warned daily, or happens at once for someone who signed in with a passkey
  added at least 3 days ago. Five wrong codes lock the authenticator for 15 minutes, doubling up
  to a day.
- **App websites**: a client can register its website, which its name links to in people's list of
  authorized apps
- **Several addresses per client**: a client registers any number of redirect and logout URIs, and
  a request must name one of them exactly.
- **PKCE enforced**: a `code_challenge` on the authorization request is carried through the
  login flow and its `code_verifier` is verified at the token endpoint. A code stored
  without a challenge still redeems without a verifier, so non-PKCE clients keep working.
- **ES256 JWT signing** from a key pair stored in R2 and published at
  `/.well-known/jwks.json`.
- **Single sign-on**: signing in to one app signs the browser in to the next, for as long as
  that session lasts. Each session has a public id, sent to relying
  parties as `sid`, and a refresh token stored only as its SHA-256 hash; the account area
  lists and revokes sessions. A refresh token redeems only for the client it was issued to,
  and only once that client authenticates.
- **RP-initiated, back-channel and front-channel logout** (OIDC Logout 1.0): logout tokens
  are dispatched to every other client with a back-channel URI, and front-channel URIs are
  rendered as hidden iframes.
- **Admin area** for clients and subjects, with a one-time reveal of a newly generated
  client secret.
- **Several secrets per client**: any of them authenticates it, and each shows when it was last
  used, recorded at most every five minutes. To change one, add a new secret, give it to the
  app, then revoke the old one; the last one cannot be revoked.
- **Content Security Policy**, enforced on every page and starting from `default-src 'none'`.
  Inline scripts and styles need the response's nonce. A sign-in step may only submit to this
  server, the app it returns to and GitHub, and load only that app's logo; with the bot check on, its
  page may also frame Turnstile. What a page adds is in
  `app/http/responses/page-policy.ts`. Blocked attempts are logged as `csp.violation`.
- **Authorization** through `@sdxc/authz`: the catalog in `app/policies/abilities.ts` and the
  policy in `app/policies/policy.ts`, whose roles are the subject's `role` column (`user`,
  and `admin`, which adds the admin area). A subject revokes only their own sessions, and
  this server's own client registration can be neither edited, deleted, nor withdrawn.
- **Machine-to-machine API**: `client_credentials` token plus `GET /api/subjects/:id`,
  answering a client about the subjects who authorized it.
- **A page before a new app**: the first time someone already signed in opens an app, a page names
  the app and the account and waits for "Continue". The answer is remembered until the person
  removes the app from their account; `prompt=none` gets `interaction_required` meanwhile.
- **New-sign-in notice**: every authentication that opens a session mails the subject the
  browser, system, device class and address it came from, with a link to the device list.
  It is delivered by the `email` job, so a failed send cannot fail a sign-in, and it carries
  no token of any kind. Authorizing another client from a browser that is already signed in
  sends nothing: nobody authenticated on that path.
- **Rate limiting** on every token, authorization and login endpoint (see below).
- **Server-rendered HTML.** First-party JavaScript is a few islands: passkeys, copy buttons, the
  address lists of a client, the strength of a new password, whether a username is free, the
  preview of a new picture or logo, what the browser is told about passkeys, and holding a form sent
  before the bot check finished.
  Dialogs are native `<dialog>` elements driven by command invokers.
- **Localized copy** through `@sdxc/i18n`; English is the only catalog today
  (`resources/locales/en.ts`), written as MessageFormat 2 messages.

## Integrations

| Service              | Purpose                                                                                            |
| -------------------- | -------------------------------------------------------------------------------------------------- |
| GitHub               | Social sign-in (OAuth app; `read:user user:email`)                                                 |
| Polar                | A subject is mirrored as a billing customer when it is first created, and Billing opens its portal |
| Cloudflare Turnstile | The [bot check](#bot-check) on the forms that email a typed address                                |
| Uptime               | The session-sweep job pings its cron monitor with `UPTIME_CRON_API_KEY`                            |

## Routes

Endpoint paths are a frozen contract: relying parties hardcode them instead of reading
discovery.

### OAuth 2.0 / OpenID Connect

| Route                                     | Methods | Description                                                                                   |
| ----------------------------------------- | ------- | --------------------------------------------------------------------------------------------- |
| `/authorize`                              | GET     | Authorization endpoint: SSO, `prompt` handling, the sign-in page, or the one before a new app |
| `/oauth/token`                            | POST    | Token endpoint; client credentials in an HTTP Basic header **or** in the form body            |
| `/oauth/revoke`                           | POST    | Token revocation                                                                              |
| `/oauth/introspect`                       | POST    | Token introspection                                                                           |
| `/userinfo`                               | GET     | UserInfo claims for a bearer access token, gated by the granted scopes                        |
| `/oidc/logout`                            | GET     | RP-initiated logout; needs `id_token_hint`, and asks the person first without one             |
| `/oidc/logout`                            | POST    | The interactive sign-out button                                                               |
| `/.well-known/openid-configuration`       | GET     | OIDC discovery document                                                                       |
| `/.well-known/oauth-authorization-server` | GET     | What an AI tool can use here, per RFC 8414, under an issuer with a scheme                     |
| `/.well-known/jwks.json`                  | GET     | Public JSON Web Key Set                                                                       |
| `/.well-known/change-password`            | GET     | Redirects to `/account/password`                                                              |
| `/.well-known/passkey-endpoints`          | GET     | Where a password manager sends someone to add or manage passkeys                              |

### Authentication

| Route                                | Methods | Description                                                              |
| ------------------------------------ | ------- | ------------------------------------------------------------------------ |
| `/auth/:provider`                    | POST    | Starts GitHub sign-in; any other provider redirects to `/authorize`      |
| `/auth/:provider/callback`           | GET     | GitHub callback: resolves or provisions the subject, then issues a code  |
| `/auth/callback`                     | GET     | This server's own client callback, for signing in to the account area    |
| `/authorize/email`                   | POST    | Takes the address: on to its password, or mails a code                   |
| `/authorize/code`                    | GET     | The code form for the address this browser asked a code for              |
| `/authorize/code`                    | POST    | Checks the code, creating the subject on first use, then issues a code   |
| `/authorize/code/cancel`             | POST    | Abandons the address and returns to the first sign-in step               |
| `/authorize/passkey`                 | POST    | Signs in with a passkey assertion, then issues a code                    |
| `/authorize/password`                | GET     | The password form for the address this browser gave                      |
| `/authorize/password`                | POST    | Checks the password, then issues a code                                  |
| `/authorize/passkey/offer`           | GET     | Offers a passkey or a password after a code or GitHub sign-in            |
| `/authorize/passkey/offer`           | POST    | `intent=enrol` or `skip` — either continues the held sign-in             |
| `/authorize/password/new`            | GET     | The form for a first password, for the held sign-in                      |
| `/authorize/password/new`            | POST    | Stores the password and continues the held sign-in                       |
| `/authorize/provider/confirm`        | GET     | Asks for a code before a GitHub address nobody proved signs in           |
| `/authorize/provider/confirm`        | POST    | `verify` checks the code, `send` mails another once the last is over     |
| `/authorize/password/confirm`        | GET     | Asks for a code from the inbox before a password, after a GitHub sign-in |
| `/authorize/password/confirm`        | POST    | `intent=send` mails the code, `verify` checks it                         |
| `/authorize/two-step`                | GET     | The code form, or the recovery code form with `?method=recovery`         |
| `/authorize/two-step`                | POST    | Checks either code and continues the held sign-in                        |
| `/authorize/two-step/setup`          | GET     | The QR code for a held sign-in whose person has no authenticator         |
| `/authorize/two-step/setup`          | POST    | Turns two-step sign-in on once a code matches                            |
| `/authorize/two-step/recovery-codes` | GET     | The codes that setup issued                                              |
| `/authorize/two-step/recovery-codes` | POST    | Forgets them and continues the held sign-in                              |
| `/authorize/continue`                | POST    | Remembers that a signed-in person wants the app, and resumes its request |
| `/authorize/agent`                   | POST    | Answers an AI tool that asked to use an app: `intent=allow` or `deny`    |
| `/authorize/two-step/reset`          | GET     | Explains the reset, takes the emailed code, or says when it opens        |
| `/authorize/two-step/reset`          | POST    | `intent=send` or `verify`                                                |
| `/two-step/reset/cancel`             | GET     | The button that stops a waiting reset, from the link in its emails       |
| `/two-step/reset/cancel`             | POST    | Stops it                                                                 |
| `/authorize/onboarding`              | GET     | Asks a new account for an optional picture, name and username            |
| `/authorize/onboarding`              | POST    | Saves what was filled in, then issues a code                             |
| `/recover`                           | GET     | Asks for a backup email, or for the code sent to it                      |
| `/recover`                           | POST    | `intent=send`, `verify` (starts the wait or finishes) or `restart`       |
| `/recover/stop`                      | GET     | The button that stops a recovery, from its warning                       |
| `/recover/stop`                      | POST    | Stops it                                                                 |
| `/authorize/keep-account`            | GET     | Asks someone signing in to an account about to be deleted to keep it     |
| `/authorize/keep-account`            | POST    | `intent=keep` continues the sign-in, `leave` changes nothing             |
| `/email/undo`                        | GET     | The button that brings an earlier address back, from its warning         |
| `/email/undo`                        | POST    | Brings it back and signs everyone out                                    |
| `/password/forgot`                   | GET     | Asks for the address to send a reset link to                             |
| `/password/forgot`                   | POST    | Mails the link, and answers the same for an address nobody has           |
| `/password/reset`                    | GET     | The form for a new password, from that link                              |
| `/password/reset`                    | POST    | Stores it and signs every device out                                     |
| `/verify-email`                      | GET     | The button that confirms an address, from the link in its email          |
| `/verify-email`                      | POST    | Confirms it                                                              |

### Account

| Route                          | Methods | Description                                                                                          |
| ------------------------------ | ------- | ---------------------------------------------------------------------------------------------------- |
| `/usernames/availability`      | GET     | `{ "available": boolean }` for `?username=`, for a signed-in or onboarding person                    |
| `/portal`                      | GET     | Where apps send people to their account; see [Linking to an account](#linking-to-an-account)         |
| `/account/profile`             | GET     | Profile overview                                                                                     |
| `/account/profile/edit`        | GET     | Edit form                                                                                            |
| `/account/profile/edit`        | POST    | Updates display name, username, picture, language and time zone                                      |
| `/account/verify-email/resend` | POST    | Mails the link that confirms the subject's address again                                             |
| `/account/sessions`            | GET     | Active sessions with device, IP and last use                                                         |
| `/account/sessions`            | POST    | `intent=revoke` or `intent=revoke-all`                                                               |
| `/account/grants`              | GET     | Clients this subject has authorized, and the AI tools they connected                                 |
| `/account/grants`              | POST    | `intent=revoke` drops the grant with its sessions and tools; `intent=disconnect-agent` ends one tool |
| `/account/connections`         | GET     | Accounts at other services that sign the subject in                                                  |
| `/account/connections`         | POST    | `intent=connect` goes to the provider, `disconnect` removes one                                      |
| `/account/support`             | GET     | Administrators' requests to open an app as the subject                                               |
| `/account/support`             | POST    | `intent=allow`, `decline` or `end`                                                                   |
| `/account/connections/finish`  | GET     | Where the provider's answer about connecting lands, through its callback                             |
| `/account/billing`             | GET     | Opens the Polar page with the subject's cards, invoices and plans                                    |
| `/account/email`               | GET     | The form for another address, or the field for the code sent to it                                   |
| `/account/email`               | POST    | `intent=send` mails the code, `verify` checks it and moves the account, `restart` starts over        |
| `/account/backup-email`        | GET     | The backup email, or the form that adds one                                                          |
| `/account/backup-email`        | POST    | `intent=send`, `verify`, `restart`, `remove`, or `stop` for a recovery under way                     |
| `/account/download`            | GET     | What a copy of the person's data has                                                                 |
| `/account/download`            | POST    | The copy, as a ZIP file with `account.json` and their picture                                        |
| `/account/delete`              | GET     | What deleting the account takes with it, or the plan to cancel first                                 |
| `/account/delete`              | POST    | Starts the 7-day wait and signs out everywhere                                                       |
| `/account/password`            | GET     | The form that changes the password, or a button that mails the link to create one                    |
| `/account/password`            | POST    | Checks the current password, stores the new one and ends every other session                         |
| `/account/passkeys`            | GET     | The subject's passkeys, with a fresh enrolment challenge                                             |
| `/account/passkeys`            | POST    | `intent=enrol`, `rename` or `remove` — one of their passkeys                                         |
| `/account/two-step`            | GET     | Whether two-step sign-in is on, and any waiting reset                                                |
| `/account/two-step`            | POST    | `intent=turn-off`, `replace`, `new-codes`, `codes-saved` or `cancel-reset`                           |
| `/account/two-step/setup`      | GET     | The QR code for a first authenticator or a proved replacement                                        |
| `/account/two-step/setup`      | POST    | Turns that authenticator on once a code matches                                                      |

### Admin

Every route requires the `admin.access` ability, which only the `admin` role holds; anyone
else is redirected to `/account/profile`. It also requires the second step: an admin signed in
with one is asked for a code, or to set an authenticator up, and returns to the page they opened. This server's own client offers no edit, secret or delete
control, and a request to change it returns to its detail page unchanged.

| Route                                | Methods | Description                                                                         |
| ------------------------------------ | ------- | ----------------------------------------------------------------------------------- |
| `/admin`                             | GET     | What needs attention, counts, sign-ins by day and method, apps and users            |
| `/admin/clients`                     | GET     | Paginated client list                                                               |
| `/admin/clients`                     | POST    | `intent=delete`                                                                     |
| `/admin/clients/new`                 | GET     | Create form                                                                         |
| `/admin/clients/new`                 | POST    | Creates a client and reveals its generated secret once                              |
| `/admin/clients/:clientId`           | GET     | Client detail with its secrets                                                      |
| `/admin/clients/:clientId`           | POST    | `intent=create-secret`, `revoke-secret`, `create-scope`, `remove-scope` or `delete` |
| `/admin/clients/:clientId/edit`      | GET     | Edit form, including the logout URIs                                                |
| `/admin/clients/:clientId/edit`      | POST    | Updates the client and its logo                                                     |
| `/admin/subjects`                    | GET     | Paginated subject list; `?q=` searches name, username, email and id                 |
| `/admin/subjects/:subjectId`         | GET     | Subject detail with sessions and connections                                        |
| `/admin/subjects/:subjectId`         | POST    | `intent=delete`, `revoke-session`, `revoke-all-sessions` or `disconnect`            |
| `/admin/subjects/:subjectId/edit`    | GET     | Edit form                                                                           |
| `/admin/subjects/:subjectId/edit`    | POST    | Updates the subject, and removes their picture when asked                           |
| `/admin/subjects/:subjectId/support` | GET     | Asks to open one of their apps as them, and lists the requests                      |
| `/admin/subjects/:subjectId/support` | POST    | Sends a request, or ends one with `intent=end`                                      |
| `/admin/support/:requestId`          | GET     | Asks for a recent two-step code, then starts the visit at the app                   |

### API and utility

| Route                      | Methods | Description                                                               |
| -------------------------- | ------- | ------------------------------------------------------------------------- |
| `/`                        | GET     | Redirects to `/authorize`                                                 |
| `/legal/privacy`           | GET     | What is stored about people, from `resources/content/legal/privacy.md`    |
| `/legal/terms`             | GET     | The rules for using an account, from `resources/content/legal/terms.md`   |
| `/health`                  | GET     | `application/health+json` report: 200 pass/warn, 503 when D1/KV/R2 fails  |
| `/user/:username/avatar`   | GET     | A person's picture or gradient, for any site; 404 for an unknown username |
| `/client/:clientId/logo`   | GET     | An app's logo, for any site; 404 for an app without one                   |
| `/reports/csp`             | POST    | Receives what a browser's Content Security Policy blocked                 |
| `/api/subjects/:subjectId` | GET     | `{ subject }` of a subject who authorized the `client_credentials` caller |

Anything unmatched renders the localized 404 page.

## Asking for a Second Step

An app whose client has **Require two-step sign-in** on needs no change: every answer it gets took
two steps, and a refresh token from before it was turned on stops working.

Any other app sends the person to `/authorize` with `acr_values=mfa` when it wants the second
step, such as before deleting something. Someone already signed in is asked for the code alone.
`max_age` is how many seconds old the last proof may be:

```ts
let url = new URL("https://auth.sergiodxa.com/authorize");
url.searchParams.set("acr_values", "mfa");
url.searchParams.set("max_age", "300");
// …plus the usual client_id, redirect_uri, response_type, scope, state and nonce
```

The request is the browser's to change, so check the ID token that comes back before going on:

| Claim       | Value                                                                        |
| ----------- | ---------------------------------------------------------------------------- |
| `acr`       | `mfa` when the sign-in took two steps; absent otherwise                      |
| `amr`       | What was used: `pwd`, `pop` (passkey), `email`, `fed` (GitHub), `otp`, `mfa` |
| `auth_time` | When the last step was proved, in epoch seconds                              |

With `prompt=none`, a missing second step answers `interaction_required`.

## Asking People to Sign In Again

A client's **Ask to sign in again** setting limits how old a sign-in may be: 1, 3, 7 or 14 days, or
none. It is checked when the app is opened and when it renews its tokens, so the app needs no
change. A refused renewal answers `invalid_grant`, and the app sends the person to `/authorize`.

The app can ask for a fresher sign-in with `max_age`. The shorter of the two decides.

## Opening an App as Someone Else

An administrator can open one app as a person who allowed it, to see a problem the way they see it.
Admin → Users → the person → **Support access** sends the request, and the person answers it at
`/account/support`.

| Step                      | Lasts  |
| ------------------------- | ------ |
| A request waiting         | 3 days |
| An allowed request        | 1 day  |
| One visit, openable again | 1 hour |

Other administrators and this server itself cannot be opened this way, and an app is offered only
once it supports it:

1. Set the client's **Support URI**. Opening the app sends the browser there with `iss` and
   `login_hint`, the third-party login OpenID Connect defines. Start the usual sign-in from it and
   send the hint back unchanged:

   ```ts
   url.searchParams.set("login_hint", request.searchParams.get("login_hint"));
   ```

2. Read who is there from the ID token. `sub` is still the person, so their data loads as always.

   | Claim           | Value                                                            |
   | --------------- | ---------------------------------------------------------------- |
   | `act`           | `{ sub, name }` of the administrator; absent in a normal sign-in |
   | `support_scope` | The permissions the person allowed, separated by spaces          |
   | `sid`           | The visit, which the logout token names when it ends             |
   | `exp`           | When the visit ends; the app's own session ends with it          |

3. Show a banner naming the administrator while `act` is present, and refuse everything
   `support_scope` leaves out. These are the app's own permissions, the same ones AI tools ask for:
   `view` and `change` until it lists its own on the client's page.
4. Register a back-channel logout URI and end the session whose `sid` arrives. That token has no
   `sub`, so the person's own sign-in stays.

There is no refresh token. UserInfo and introspection report `act` too, and refuse the visit's access
token from the moment it ends.

## Connecting AI Tools to an App

A person can let an AI tool use one of their apps over MCP by signing in here, with no API key to copy.
The tool gets a token for that app alone, and they see and disconnect it at `/account/grants`.

The tool is known by its [Client ID Metadata Document](https://datatracker.ietf.org/doc/draft-ietf-oauth-client-id-metadata-document/),
whose address is its `client_id`, so there is nothing to register here.

| What                          | Lasts      |
| ----------------------------- | ---------- |
| The question, once shown      | 10 minutes |
| An access token               | 15 minutes |
| A connection that is not used | 30 days    |

To let tools use an app:

1. Set the client's **MCP address**, the exact address of its MCP endpoint.
2. Verify the tokens with `@sdxc/auth`. They have their own issuer, with a scheme:

   ```ts
   let issuer = Issuer.for("https://auth.sergiodxa.com", { discovery: "oauth" });
   let api = new ResourceServer(issuer, {
   	resource: "https://uptime.example.com/mcp",
   	metadata: { scopesSupported: ["view", "change"] },
   });
   let token = await api.verifyRequest(request);
   ```

3. Serve `api.metadata()` at `api.metadataUrl`, and answer a request without a valid token with `401`
   and `api.challenge()` in `WWW-Authenticate`. The tool finds this server from there.
4. Load the person by `sub`. `client_id` is the tool, and `scope` what the person gave it. Refuse
   everything else.

The scopes are `view` and `change` until the app lists its own, on the client's page under
**Permissions**. Each has the scope the app reads, the words people read, and whether it
makes changes: those are given only when ticked. List the same names in `scopesSupported`.

An app's two-step and sign-in age rules apply when a person connects a tool. A tool disconnected here
keeps working until its access token runs out.

## Linking to an Account

People change their name, picture, email and password here, not in each app. An app links to it with a
plain URL, such as behind a "Manage account" button:

```text
https://auth.sergiodxa.com/portal?client_id=<client id>&page=profile&return_to=https://app.example.com/settings
```

| Parameter   | Meaning                                                                                   |
| ----------- | ----------------------------------------------------------------------------------------- |
| `page`      | What to open. Anything else, or nothing, opens `profile`                                  |
| `client_id` | The app, so the page can name it                                                          |
| `return_to` | Where **Back to** _app_ leads. It must be on the origin of one of the app's redirect URIs |

`page` is one of `profile`, `edit-profile`, `email`, `sessions`, `apps`, `password`, `passkeys`,
`connections`, `two-step`, `billing` or `delete`.

There is nothing to request first: the link holds no secret and signs nobody in. Someone signed in here
goes straight to the page, and anyone else signs in on the way. The way back shows for an hour. A
`return_to` that is not allowed only leaves it out.

An app sees a changed name or picture the next time it asks `/userinfo` or gets a new ID token.

## Account Deletion Events

When an account is deleted, each app its person used gets a POST at `/.well-known/security-events` on
the host of its first `https` redirect URI, so an app only has to add that route. The client's
**Account deletion URI** names another address. The body is a signed token (`Content-Type: application/secevent+jwt`), the account-purged event
of the [RISC profile](https://openid.net/specs/openid-risc-1_0-final.html):

```json
{
	"iss": "auth.sergiodxa.com",
	"aud": "<client id>",
	"iat": 1797000000,
	"jti": "<the same each time it is sent>",
	"sub_id": { "format": "iss_sub", "iss": "auth.sergiodxa.com", "sub": "<person's id>" },
	"events": { "https://schemas.openid.net/secevent/risc/event-type/account-purged": {} }
}
```

To take it:

1. Verify the signature with the JWKS, then `iss`, `aud`, the `typ` header (`secevent+jwt`) and the
   event's name. There is no `exp`, so do not require one.
2. Delete what the app has about `sub_id.sub`. Getting the same event again has to be harmless.
3. Answer `202` once the deletion is done or safely queued, and `400` to a token that is not valid. An
   empty one is sent to learn whether the app listens, before its person is told that it does.

Any answer outside `2xx`, or none in 10 seconds, is tried again: three times in the first half hour and
then once a day for 30 days. A `404`, `405` or `410` at the default address means that nobody listens, and
ends it. Such an app is listed to the person as one that may keep their data.

## Rate Limiting

Implemented with [Cloudflare rate limiting bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
through `@sdxc/rate-limit`. Limits are per Cloudflare location (edge-local).

| Endpoint                                                                           | Limit       | Key                                         |
| ---------------------------------------------------------------------------------- | ----------- | ------------------------------------------- |
| `POST /oauth/token`                                                                | 20 req/min  | client id for `client_credentials`, else IP |
| `POST /oauth/introspect`                                                           | 100 req/min | client id                                   |
| `POST /oauth/revoke`                                                               | 50 req/min  | client id                                   |
| `GET /authorize`                                                                   | 30 req/min  | IP                                          |
| `POST /authorize/*`, `POST /auth/*`, `POST /account/two-step*`, `POST /two-step/*` | 10 req/min  | IP                                          |
| `GET /usernames/availability`                                                      | 60 req/min  | subject id                                  |

`POST /account/password` spends the 10 req/min per IP too, and each guess at the current password
also spends the 10 req/min per account that the sign-in page's password form does.

A picture sent to `/authorize/onboarding` or `/account/profile/edit` spends the same 10 req/min
per IP; those forms without one spend nothing.

An IP key is the client's IPv4 address, or the `/64` its IPv6 address belongs to, so a
client rotating addresses inside its prefix spends one budget. Requests whose
`CF-Connecting-IP` is absent or malformed share a single budget.

The [bot check](#bot-check) comes after these limits and changes none of them, on or off.

A development server (`bun dev`) allows ten times the two IP budgets, 300 authorization
requests and 100 logins a minute, so the executable spec suite in `spec/` can sign in a
dozen times a minute from one address. Production builds carry the limits in the table.

A refused request answers `429` with
`{ "error": "too_many_requests", "error_description": "Rate limit exceeded. Please try again later." }`,
the `RateLimit` / `RateLimit-Policy` fields, and `Retry-After` set to the limiter's full
window. The bindings report no quota state, so `remaining` is omitted rather than guessed,
and the limits declared in `cloudflare.config.ts` must stay in step with the adapters in
`app/services/rate-limiters.ts` or the emitted headers go stale. A binding that cannot
answer is logged and the request is allowed through: a limiter outage must not stop token
issuance.

A browser opening a page or sending a form asks for HTML, and reads a page that says to wait
under the same status and `Retry-After`.

## KV Key Layout

A deploy reads what the previous one wrote, so the keys and the stored JSON stay
interchangeable between the two.

| Key                                       | TTL            | Contents                                   |
| ----------------------------------------- | -------------- | ------------------------------------------ |
| `authz-code:<code>`                       | 10 min         | An issued authorization code               |
| `agent-code:<code>`                       | 10 min         | An authorization code issued to an AI tool |
| `agent-document:<sha256>`                 | 5 min to 1 day | What an AI tool's metadata document says   |
| `clients:<clientId>`                      | 7 days         | A client resolved for `/api/*`             |
| `clients:<clientId>:subjects:<subjectId>` | 7 days         | One client's copy of a subject             |
| `session:<id>`                            | 30 days        | A browser session record                   |

**Operator note:** because the API's client lookup is cached for seven days, a client that
is deleted keeps authenticating against `/api/*` until its entry expires. Purge the
`clients:<clientId>` key when a client must lose access immediately. Revoking a secret stops new
tokens at once, while an access token already issued with it works until it expires.

## Database

Every table is mirrored in `database/schema.ts`, and every timestamp column is an integer holding epoch
milliseconds. `sessions.id` is a public UUID, the `sid` relying parties see; the refresh
token handed to clients is stored only as `sessions.refresh_token_hash`.

A client authenticates with its rows in `client_secrets`. `clients.secret` keeps the value it was
registered with and authenticates nothing.

`subjects.avatar_uploaded_at` is set while the account's picture is in the `AVATARS` bucket, under
`avatars/<subject id>`. `subjects.avatar` holds only the address of a picture hosted elsewhere.
`clients.logo_uploaded_at` and `clients.logo_url` work the same way for a client's logo, under
`logos/<client id>` in the same bucket.

An authenticator's secret is stored encrypted, and recovery codes as keyed hashes, both with
keys derived from `TWO_STEP_SECRET`. Changing that secret makes every stored authenticator and
recovery code unusable, so it is set once and kept.

`audit_events` has no foreign keys, so an entry outlives the account and the app it names. It holds
ids and never names, except the name of a deleted app. Deleting an account clears the IP address and
browser from the entries it made or that are about it.

`visit_id` groups the entries of one visit. The id lives in the `auth:visit` cookie, which starts with
the first page somebody loads, is renewed by every request, and ends after 30 minutes without one, on
signing out, or when somebody else acts in the same browser.

Each table is read and written through an `@sdxc/data-model` model in `app/models/`, bound
per request and per job as `ctx.models`. The models generate ids, client secrets and session
expiries on create, so a row written through them always carries what the schema
leaves to the application.

Migrations are located in `database/migrations/`.

```bash
sdxc run db migrate           # Apply migrations to the local D1 copy `bun dev` serves
sdxc run db migrate --remote  # Apply migrations to production
```

## Scripts

| Script      | Description                                      |
| ----------- | ------------------------------------------------ |
| `dev`       | Start the dev server on port 3002                |
| `build`     | Build the worker and client bundles              |
| `start`     | Preview the production build                     |
| `typecheck` | Type-check the app                               |
| `cli`       | Run an app command, as `sdxc run <command>` does |

## Deployment

The worker is configured in `cloudflare.config.ts` and deployed with the `cf` CLI.
`sdxc deploy` builds, applies any pending migration with `sdxc run db migrate --remote`, then
uploads that build output as-is with `sdxc run deploy` (`cf deploy --prebuilt`).

```bash
sdxc deploy
```

The `auth-avatars` R2 bucket must exist before the first deploy that binds it.

Secrets are set with `cf workers secrets update`.

## Bot check

Three signed-out forms email whatever address somebody types, so each shows a
[Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) widget once it is on: the first
step of sign-in, `/recover` and `/password/forgot`. Most people see it pass on its own.

Asking for another code needs no second check, since it goes to the address this browser already
passed one for and counts against that address's own limit. Passkey and GitHub sign-in have no check,
and neither do the forms that write to an address the account already has.

| When                                                        | What happens                                                              |
| ----------------------------------------------------------- | ------------------------------------------------------------------------- |
| The check is refused, expired, missing or from another site | The form comes back with the address and a message, the same for everyone |
| Turnstile does not answer, or a key is wrong                | The form goes on and the log gets `bot_check.unavailable`                 |
| Either key is unset                                         | No widget and no check                                                    |
| The browser runs no JavaScript                              | The form cannot be sent; sign-in points to GitHub instead                 |

The rate limits apply in every case. `/health` has a `turnstile` probe while the check is on, which
warns when Turnstile does not answer or refuses the secret.

A widget can serve several sites, so a check counts only when Cloudflare says it was passed on the host
the form was sent to. Cloudflare's test keys name no real host and skip that.

Production has the check on, and a deploy requires its secret. To set it up, or move to another widget:

1. In the Cloudflare dashboard, open **Turnstile** and the widget. It uses the **Managed** mode with
   pre-clearance off, and its hostnames include `auth.sergiodxa.com`.
2. Set the secret key, typing it when the command asks:

   ```bash
   cf workers secrets update TURNSTILE_SECRET_KEY --worker auth --type secret_text
   ```

3. Put the site key, which is public, in `TURNSTILE_SITE_KEY` at the top of `cloudflare.config.ts`.
4. Deploy, and check that `/health` shows `turnstile` passing. The privacy policy adds the paragraph in
   `resources/content/legal/bot-check.md` on its own.

Blanking the constant and deploying turns it off again, and removes the secret.

Locally, `.env.example` has Cloudflare's test keys, which always pass. Set the secret to
`2x0000000000000000000000000000000AA` to see a refusal.

## Picture check

Uploads, and the pictures copied from GitHub, are checked with
[Arachnid Shield](https://projectarachnid.com/) once it is on. It is free, and needs an account.

1. [Apply for an account](https://projectarachnid.com/en/api/accounts/register/).
2. Put both values in `.dev.vars` and upload a PNG, a JPEG and a WebP locally, to see each one accepted.
3. In `cloudflare.config.ts`, move `ARACHNID_SHIELD_USERNAME` and `ARACHNID_SHIELD_PASSWORD` out of the
   block for local builds, next to the other secrets.
4. Set both with `cf workers secrets update <name> --worker auth`, then deploy. That turns the check on.

Production has the check off, so neither secret is needed to deploy. Once they are declared, both are.

The privacy policy says that pictures are sent to this service only while the check is on. That part is in
`resources/content/legal/picture-check.md`. With the check off, an administrator removes a picture from
the Edit page of its person in Admin.

An uploaded picture is stored at once and shown to its owner alone, at `/account/picture`. The
`avatars.check` job then sends it to the service. Once it is cleared, everyone sees it; until then they
see the picture before it. Logos are checked while their form is saved, since only administrators add
them, and a GitHub picture in the job that copies it.

A match is deleted, and the log records `picture.matched` with the file's SHA-256 and its category. The
person is told on their profile that the picture cannot be used. Many countries require a report of a match, which is made by hand. When the
service cannot answer, `picture.unchecked` says why, and the picture keeps waiting: it is tried again
within minutes and then once a day. Only known pictures match, so a new one is still for an administrator to remove.

## Environment Variables

See `.env.example` for required environment variables. Mail adds none: the sender identity
is a constant in `app/emails/sender.ts` and delivery is the `EMAIL` binding, so there is no
API key, host or `From` to configure per environment.

`COOKIE_SESSION_SECRET`, `TWO_STEP_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and
`UPTIME_CRON_API_KEY` are plain worker secrets, and so is `TURNSTILE_SECRET_KEY` for the
[bot check](#bot-check): `.dev.vars` locally,
`cf workers secrets update` in production. Each one is declared in `cloudflare.config.ts`
with `bindings.secret()`, which is what gives it a type on `env`; `.dev.vars` only supplies
values, and a key it holds that the config does not declare never reaches the worker.

The Polar access token is not. It is the `POLAR_ACCESS_TOKEN` Secrets Store binding
declared in `cloudflare.config.ts`, read as `await env.POLAR_ACCESS_TOKEN.get()` by
`app/initializers/billing.ts`, and there is nothing to set with `cf workers secrets` — rotating it is a Secrets Store operation and
takes effect without redeploying. The token needs `subscriptions:read`, since the
page that deletes an account looks for a plan that renews.

A store binding has no value outside Cloudflare's network, and the local simulation of it
is an empty store, so `get()` throws during `bun dev`. Set `POLAR_ACCESS_TOKEN_LOCAL` in
`.dev.vars` and the token reader falls back to it. The config declares that secret outside
production builds only, so production has no such variable and a failed read there stays a
failure. The fallback only matters for the one path that bills —
provisioning a subject that has never signed in before — so leaving it unset is fine until
you exercise a first-time sign-in locally. Tests never need it: they bill against an
in-memory platform.
