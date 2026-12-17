# reader

Follow any site that publishes RSS or Atom and read everything it writes in one place.

Production URL: https://reader.sergiodxa.com

## Start

```sh
bun install
cp .env.example .dev.vars
sdxc run typegen
sdxc run db migrate
bun dev
```

The development server answers at http://localhost:3006. Run `sdxc run typegen` again
whenever you change a binding in `wrangler.jsonc`.

### Sign in locally

Signing in normally goes through auth.sergiodxa.com. To use the signed-in app without it,
add this line to `.dev.vars` and restart `bun dev`:

```sh
DEV_LOGIN=true
```

The home page's header then shows **Development sign-in** beside **Sign in**, which leads to
http://localhost:3006/dev/login. Its button signs you in as the seed reader in
`database/seed.ts` (Ada Lovelace, `ada@reader.localhost`, on Premium). The first time, it
follows a set of real feeds, files them into folders, pins one, reads and saves some posts,
labels two and keeps a search. Later sign-ins leave that library as it is.

The route exists only when `DEV_LOGIN` is `true` and the request's host is `localhost`,
`127.0.0.1`, `[::1]` or a `.localhost` name. Otherwise it answers 404. Keep the switch in
`.dev.vars` only, never in `.env.example` or a deployed Worker's configuration.

## Everyday commands

```sh
sdxc make controller tags/merge                       # a page, mapped in routes/web.ts
sdxc make migration add-feed-language --chain catalog # then: sdxc run db migrate
sdxc make command feeds/recount                       # then: sdxc run feeds recount

sdxc run db console                                   # SQL prompt over the local feed catalog
sdxc run about                                        # the versions the app runs on
```

`sdxc run db migrate` applies the feed catalog's chain in `database/catalog-migrations`; the
`database/migrations` and `database/feed-migrations` chains belong to the Durable Objects,
which apply them themselves when they boot. From the repo root: `bun check` (format, lint
and type check in one pass) and `bun run test`.

## Cloudflare Services

| Service        | Binding            | Purpose                                                        |
| -------------- | ------------------ | -------------------------------------------------------------- |
| KV             | `KV`               | Sessions, the OIDC cache, each feed's head, extracted articles |
| Durable Object | `USER`             | One object per reader: settings, subscriptions and posts       |
| Durable Object | `FEED`             | One object per canonical feed: the fetching and its items      |
| D1             | `PLATFORM_DB`      | The feed catalog, billing, support visits, deleted accounts    |
| Rate limiter   | `MCP_RATE_LIMITER` | The burst budget in front of the agent endpoint                |
| Queue          | `QUEUE`            | Background jobs: a feed's history walk, an account's erasure   |

Each `USER` object is addressed by the reader's OIDC subject and keeps its own SQLite,
migrated at boot. Fetching belongs to the feed rather than to any one follower: each `FEED`
object polls its own document at the cadence its measured publishing rate earns and
publishes its head, and a reader opening the
app compares that against what they have and materializes what they are missing behind the
page they were served.

Plans are sold through Polar, reached with `@sdxc/billing` from `app/initializers/billing.ts`. The
platform delivers to `POST /webhooks/billing`, which verifies the signature, records the
delivery, and re-reads what the customer holds rather than trusting what arrived; a cron
trigger re-reads every reader who has ever bought something, so a lost delivery is repaired
within a day. The tier each reader is on lives on their own object, which is where every
limit is compared against the count it caps, and where `@sdxc/authz` decides what the tier,
the operational switches and an agent's credential allow (`app/policies/`). What a person can let
somebody else do is one list, `app/policies/permissions.ts`.

Observability is enabled. The KV namespace and D1 database ids in `wrangler.jsonc` are
placeholders; [First deploy](./docs/first-deploy.md) lists them with everything else that has
to exist before the first deploy.

## Features

- Sign-in through the OpenID Connect provider at auth.sergiodxa.com
- One list of every post across every followed feed, which continues as you scroll it
- The same list narrowed to what is read or unread, to words you searched for, or to both.
  A search finds the posts holding every word in their title, summary or author; quote a
  phrase to find it as written, put `OR` between two words to find either, and lead a word
  with `-` or `NOT` to leave out the posts holding it. `OR`, `AND` and `NOT` are operators in
  capitals; quote them to search for the word
- Follow a feed by its own address or by the address of a site that advertises one
- A feed's older posts on following it, when it publishes archives or pages (RFC 5005): up to
  ten archive or page documents and 500 posts, fetched behind the follow
- A post a complete feed (RFC 5005 `fh:complete`) stops listing leaves your list too, unless
  you saved it
- Unfollow a feed, which takes its posts with it
- The article behind a post's link, fetched when you open that post and read in place,
  with the publisher named and the original a click away — on the paid plan
- A count of what is waiting the moment you open the reader, fetched behind the page
- A refresh schedule taken from each feed's own publishing rate, from every fifteen minutes
  for a feed publishing ten times a day to weekly for one that has published nothing in a month
- A check on demand for one feed or for all of them, on top of the one its schedule gives it
- Per-feed control of how long its posts stay, from three hours to forever
- Folders: group your feeds under a name and read the whole group as one stream
- Save a post, which keeps it whatever every other rule here would do to it
- Mark one feed or the whole queue read at once
- Import and export your subscriptions as OPML, folders and all
- Download all your data in one ZIP: subscriptions as OPML, the posts you kept (with their
  labels) as CSV, and both as JSON
- Free, Paid and Premium plans, each sized by how many feeds, saved posts and posts in all
  it keeps: 25,000 posts on Free, 1,500,000 on Paid and 3,000,000 on Premium
- A failed payment keeps everything for a fortnight, and nothing is ever deleted by a plan
  change: a plan you are over refuses what is new and leaves what is yours where it is
- A light or dark scheme and a serif or sans reading face, both decided before the page is
  painted and both following you to any browser you sign in on
- A podcast or video attachment played in the post's own page, by the browser's own player
- A swipe across a row on a phone marks the post read, which the mark at its head also does
- An agent surface at `POST /mcp` speaking the Model Context Protocol: read the queue,
  search it, list and read feeds, and — when you allow it — mark, keep, follow and unfollow.
  You sign in from the assistant and choose what it may do, or give it a token you mint in
  Settings; on the paid plan
- Support visits: a person who asked for help lets support open Reader as them, for as long and
  as far as they chose. A strip on every page says who is acting as whom, settings, tokens,
  plans and exports stay closed, and looking around marks nothing read
- A link to your account at auth.sergiodxa.com, in your menu and in Settings, where you change
  your name, picture, email and password
- Deleting your account at auth.sergiodxa.com erases everything here too: the subscription is
  cancelled first, then your feeds, posts, settings, tokens and billing records go. A step that
  fails is tried again within minutes, and every day after that
- Interface in English and Spanish, resolved per request
- Public pages publish a canonical URL, Open Graph and Twitter cards (site and creator
  `@sergiodxa`), schema.org JSON-LD and microformats naming the publisher and each help
  article. Signed-in pages, the 404 and the sign-in and sign-out pages ask not to be indexed

## Integrations

- **auth.sergiodxa.com** - OpenID Connect provider for sign-in and sign-out, and the OAuth server
  AI tools sign a person in with. Its access tokens are accepted at `/mcp`, whose address and
  permissions are registered there. It also starts support visits at `/auth/support` and says when
  one ends at `/webhooks/auth/logout`, and says when an account is deleted at
  `/.well-known/security-events`
- **Polar** - the payment platform the plans are sold and billed through

## Routes

### Public

| Route                                       | Description                                                |
| ------------------------------------------- | ---------------------------------------------------------- |
| `/`                                         | Landing page; a signed-in visitor is sent to `/reading`    |
| `/features/:slug`                           | One feature's page, for each slug in `config/marketing.ts` |
| `/for/:slug`                                | One way of reading: news, developers, research, podcasts   |
| `/vs/:slug`                                 | Comparison with Feedly, Inoreader, Feedbin or NewsBlur     |
| `/docs`                                     | Help hub: where to start, topics and every section         |
| `/docs/:slug`                               | One help page, from `resources/docs/registry.ts`           |
| `/docs/feedback`                            | `POST` records a page's "Was this helpful?" vote           |
| `/support`                                  | The support form, mailed to the support inbox              |
| `/auth`                                     | `GET` completes the OIDC callback, `POST` starts the flow  |
| `/auth/support`                             | Where auth.sergiodxa.com sends support to start a visit    |
| `/logout`                                   | `GET` confirms, `POST` ends the session                    |
| `/.well-known/oauth-protected-resource/mcp` | Where an AI tool learns how a person signs in to `/mcp`    |

### Signed in

| Route                          | Description                                    |
| ------------------------------ | ---------------------------------------------- |
| `/reading`                     | Every post, narrowed by `show` and by `q`      |
| `/reading/read`                | `POST` takes every unread post out of it       |
| `/reading/:feed`               | One feed, its health and its posts             |
| `/reading/:feed/:item`         | One post, and the article behind its link      |
| `/reading/folders/:folder`     | One folder's feeds, read as one stream         |
| `/saved`                       | The posts you asked to keep                    |
| `/feeds`                       | `POST` follows a feed                          |
| `/feeds/refresh`               | `POST` checks every feed now                   |
| `/feeds.opml`                  | Your subscriptions as OPML                     |
| `/feeds/import`                | `POST` follows everything in an OPML file      |
| `/feeds/:feedId`               | `DELETE` unfollows a feed                      |
| `/feeds/:feedId/refresh`       | `POST` checks that feed now                    |
| `/feeds/:feedId/read`          | `POST` marks that feed's posts read            |
| `/feeds/:feedId/velocity`      | `POST` sets how long that feed's posts stay    |
| `/feeds/:feedId/folder`        | `POST` files that feed into a folder           |
| `/folders`                     | `POST` makes a folder                          |
| `/folders/:folderId`           | `POST` renames it, `DELETE` takes it away      |
| `/items/:itemId/read`          | Marks an item read                             |
| `/items/:itemId/save`          | Keeps an item, or stops keeping it             |
| `/settings`                    | Your plan, how your pages look, OPML           |
| `/settings/export.zip`         | Everything you keep, as one ZIP                |
| `/settings/appearance`         | `POST` sets the scheme and the reading face    |
| `/settings/tokens`             | `POST` mints an agent token, shown once        |
| `/settings/tokens/:tokenId`    | `DELETE` stops that token answering            |
| `/mcp`                         | `GET` explains it, `POST` answers an agent     |
| `/billing/checkout/:plan`      | `POST` opens the hosted page that sells a plan |
| `/billing/portal`              | `POST` opens the hosted page that manages one  |
| `/webhooks/billing`            | `POST` where the payment platform delivers     |
| `/webhooks/auth/logout`        | `POST` where a support visit's end is told     |
| `/.well-known/security-events` | `POST` where a deleted account is told         |

## Scripts

| Script      | Description                        |
| ----------- | ---------------------------------- |
| `dev`       | Start development server           |
| `build`     | Build for production               |
| `start`     | Preview the production build       |
| `cli`       | The command line `sdxc run` starts |
| `typecheck` | Type check with `tsc`              |

## Commands

| Command                          | Description                                                                  |
| -------------------------------- | ---------------------------------------------------------------------------- |
| `sdxc run about`                 | The app's name and the versions it runs on                                   |
| `sdxc run typegen`               | Generate the Cloudflare binding types                                        |
| `sdxc run db migrate`            | Apply the feed catalog migrations locally                                    |
| `sdxc run db migrate --remote`   | Apply the feed catalog migrations to production                              |
| `sdxc run deploy`                | Upload the built Worker with `wrangler deploy`                               |
| `sdxc run db console`            | Run SQL against the local feed catalog                                       |
| `sdxc run emails preview <name>` | Print an email from its `preview()`; `bun dev` shows every one at `/_emails` |

## Database

The feed catalog in D1 is migrated from `database/catalog-migrations`. Each reader's and each
feed's own SQLite migrates itself when its Durable Object boots.

Code reads and writes those tables through `@sdxc/data-model` models in `app/models/`,
one registry per database: `user/` for a reader's object, `feed/` for a feed's object and
`catalog/` for D1.

```bash
sdxc run db migrate
sdxc run db migrate --remote
```

## Deployment

```bash
sdxc deploy
```

It builds, applies the feed catalog migrations production lacks, then runs `sdxc run deploy`.

## Documentation

- [First deploy](./docs/first-deploy.md) — resources, secrets and outside services to set up
  before the first production deploy

## Environment Variables

See `.env.example` for required environment variables.
