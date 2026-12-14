# @sdxc/user-agent

Read a `User-Agent` string into its browser, engine, operating system and device.

## Installation

```sh
npm add @sdxc/user-agent
```

The `./middleware` and `./helpers` entry points plug into the router from
[`remix`](https://www.npmjs.com/package/remix).

## Usage

### Parse a header

```typescript
import { parse } from "@sdxc/user-agent";

let ua = parse(request.headers.get("user-agent") ?? "");

ua.browser; // { name: "Safari", version: "17.4" }
ua.engine; // { name: "WebKit", version: "605.1.15" }
ua.os; // { name: "iOS", version: "17.4" }
ua.device; // { type: "mobile", vendor: "Apple", model: "iPhone" }
```

Every field is `string | null`: a part the string does not reveal reads as `null`, so a crawler
or an empty header comes back as the same shape with nothing in it.

### Tell bots apart

```typescript
import { isBot } from "@sdxc/user-agent";

isBot("Mozilla/5.0 (compatible; Googlebot/2.1)"); // true
isBot(""); // true
```

### Parse once per request

```typescript
import { userAgent } from "@sdxc/user-agent/middleware";
import { createRouter } from "remix/router";

let router = createRouter({ middleware: [userAgent()] });

router.get("/download", (ctx) => {
	ctx.userAgent.os.name; // "macOS"
	ctx.userAgent.device.type; // "desktop"
	return new Response("ok");
});
```

### Ask a question of it

```typescript
import { parse } from "@sdxc/user-agent";
import { isTouch } from "@sdxc/user-agent/helpers";

isTouch(); // the current request, through asyncContext()
isTouch(ctx); // a request context
isTouch(parse(header)); // a user agent already parsed
```

## Command line

```sh
sdxc pkg user-agent parse "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1"
# Safari 17.4	WebKit 605.1.15	iOS 17.4	mobile Apple iPhone
```

`sdxc pkg user-agent` runs through [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit), which uses the version your project installs or caches the published one. The command line runs on `@sdxc/cli`, an optional peer a library install leaves out; without the kit, name it and `@remix-run/async-context-middleware`, `@remix-run/data-schema` and `@remix-run/fetch-router` for npx: `npx -p @sdxc/user-agent -p @sdxc/cli -p @remix-run/async-context-middleware -p @remix-run/data-schema -p @remix-run/fetch-router sdxc-user-agent --help`.

`parse` prints the browser, engine, operating system and device as tab-separated columns, with
`-` for a part the string does not reveal. With no argument it reads one string per line of
stdin, so a log's User-Agent column pipes through it; `--json` prints one object per string.

```sh
cut -f5 access.log | sdxc pkg user-agent parse --json
```

## API

### `parse(userAgent: string): UserAgent`

Reads the browser, engine, operating system and device a string describes. Each part is read on
its own, so a half-recognized string answers for the parts it reveals; it never throws.

### `isBot(header: string): boolean`

Whether the header names automated software: search and AI crawlers, link-preview fetchers
(`facebookexternalhit`, `Slackbot`, `WhatsApp`), uptime monitors, headless browsers and HTTP
libraries such as `curl`. An empty or blank header counts as a bot, since every browser sends one.

### `userAgent(): Middleware`

From `@sdxc/user-agent/middleware`. Parses the request's `User-Agent` header and publishes it as
`ctx.userAgent`, typed on every request context once the module is imported.

### `CurrentUserAgent`

From `@sdxc/user-agent/middleware`. The context key the middleware writes, read as
`ctx.get(CurrentUserAgent)`. Its default is the all-`null` shape, so a context the middleware never
touched still answers.

### Predicates

From `@sdxc/user-agent/helpers`. Each takes an optional `UserAgentSource` and returns a boolean.
With no argument it reads the current request through `asyncContext()` from
`remix/middleware/async-context`; outside a request it reads the all-`null` shape and answers
`false`.

- `isApplePlatform()`: macOS, iOS or iPadOS.
- `isAndroid()`: Android, phones and tablets alike.
- `isMobile()`: a phone.
- `isTablet()`: a tablet.
- `isDesktop()`: a computer, including an iPad that requested the desktop site.
- `isTouch()`: a phone or a tablet.

### Types

#### `UserAgent`

`{ raw: string; browser: Browser; engine: Engine; os: OperatingSystem; device: Device }`. `raw`
is the string that was parsed, for forwarding it verbatim, as a spam or analytics provider
expects.

#### `Browser`

`{ name: BrowserName | null; version: string | null }`, the version spelled as the string spells
it (`"122.0.6261.89"`). A browser built on another's engine names itself, so Edge, Opera, Samsung
Internet and the iOS builds of Chrome, Firefox and Edge are reported as those browsers.

#### `Engine`

`{ name: EngineName | null; version: string | null }`. Every iOS browser renders through WebKit,
so Chrome on an iPhone reports `Chrome` as its browser and `WebKit` as its engine. Blink and WebKit
report the WebKit build number.

#### `OperatingSystem`

`{ name: OperatingSystemName | null; version: string | null }`, in the platform's own numbering.
Windows 11 sends the same token as Windows 10 and reads as `"10"`; Safari reports macOS as
`10.15.7` whatever the real release; an iPad reads as `"iPadOS"` from version 13 and `"iOS"`
before it.

#### `Device`

`{ type: DeviceType | null; vendor: DeviceVendor | null; model: string | null }`. The model is
`"iPhone"`, `"Pixel 8"` or `"SM-G991B"` where the string names one, and `null` where Chromium
sends its `K` placeholder. An iPad that requested the desktop site reads as a desktop Mac.

#### `UserAgentSource`

From `@sdxc/user-agent/helpers`. A `UserAgent` or a request context the middleware has populated.

#### `BrowserName`, `EngineName`, `OperatingSystemName`, `DeviceType`, `DeviceVendor`

String unions of every value each field can hold, so a `switch` over a name is exhaustive.
`DeviceType` is `"mobile"`, `"tablet"`, `"desktop"`, `"tv"` or `"console"`.

## Pattern: Naming A Device A Person Will Recognize

A session list or a login notification needs one short line naming where a request came from:
the model when the string gives one, otherwise the browser and the system together.

```typescript
import { parse } from "@sdxc/user-agent";

export function describeDevice(header: string): string {
	let { browser, os, device } = parse(header);

	if (device.model) return device.model;
	if (browser.name && os.name) return `${browser.name} on ${os.name}`;

	return browser.name ?? os.name ?? "Unknown device";
}

describeDevice(chromeOnAPixel); // "Pixel 8"
describeDevice(safariOnAMac); // "Safari on macOS"
```

## Pattern: Serving A Platform's Own Download

A download page picks the build that matches the visitor and lists the rest below it. A `null`
means the string gave no answer, and the page shows every build.

```typescript
import type { OperatingSystemName } from "@sdxc/user-agent";

import { parse } from "@sdxc/user-agent";

function buildFor(name: OperatingSystemName | null) {
	switch (name) {
		case "iOS":
		case "iPadOS":
			return "app-store";
		case "Android":
			return "play-store";
		case "macOS":
			return "macos-dmg";
		case "Windows":
			return "windows-exe";
		default:
			return null;
	}
}

let suggested = buildFor(parse(request.headers.get("user-agent") ?? "").os.name);
```

## Pattern: Counting Only Human Visits

Crawlers and preview fetchers parse as all-`null`, so `isBot` is the check that keeps them out of
analytics and session storage.

```typescript
import { isBot } from "@sdxc/user-agent";
import { userAgent } from "@sdxc/user-agent/middleware";
import { createRouter } from "remix/router";

let router = createRouter({
	middleware: [
		userAgent(),
		async (ctx, next) => {
			if (!isBot(ctx.request.headers.get("user-agent") ?? "")) {
				await analytics.track(ctx.url.pathname, ctx.userAgent.browser.name);
			}
			return next();
		},
	],
});
```

## Pattern: Adapting A View Deep In A Render

With `asyncContext()` before `userAgent()`, a helper or component anywhere in the request asks
without being handed the context.

```typescript
import { isApplePlatform, isTouch } from "@sdxc/user-agent/helpers";
import { userAgent } from "@sdxc/user-agent/middleware";
import { asyncContext } from "remix/middleware/async-context";
import { createRouter } from "remix/router";

let router = createRouter({ middleware: [asyncContext(), userAgent()] });

export function searchShortcut() {
	if (isTouch()) return null;
	return isApplePlatform() ? "⌘K" : "Ctrl K";
}
```

## Pattern: Gating On A Browser Version

Versions stay strings, so compare the major number you parse from them.

```typescript
import { parse } from "@sdxc/user-agent";

let { browser } = parse(request.headers.get("user-agent") ?? "");

let major = Number.parseInt(browser.version ?? "", 10);
let needsPolyfill = browser.name === "Safari" && major < 16;
```

## Performance

Reading and checking headers against the packages people install for the same job, over a mix of
50 real headers sent 100 times: desktop and mobile browsers, Facebook and Instagram in-app web
views, a television and a console, then search and AI crawlers, link-preview fetchers, a headless
browser and HTTP clients.

- **Parsing**: `parse` against ua-parser-js's `UAParser(header).getResult()`, bowser's
  `Bowser.parse` and detect-browser's `detect`. ua-parser-js also reads the CPU architecture, and
  detect-browser reads only the browser and the system, with no engine or device.
- **Bots**: `isBot` against isbot's `isbot`, counting the bots in the mix; both find the same 15.

The parsers read the same browser and system from most browser headers in the mix, under their
own names (`Mobile Safari` and `Safari`, `Windows NT 10.0` and `10`). Where they differ:

- ua-parser-js and detect-browser name the Facebook and Instagram in-app browsers, where this
  package reads the web view's Chrome on Android and no browser on iOS.
- This package reads an iPad on 13 or later as iPadOS; the others read iOS.
- detect-browser reads Vivaldi and UC Browser as Chrome.
- ua-parser-js and bowser read Tizen as a television's system, where this package reads Linux.
- bowser names crawlers as browsers, so Googlebot parses as `Googlebot 2.1`.
- ua-parser-js names `HeadlessChrome` as Chrome Headless; this package and bowser read Chrome.

Every row is timed on the same headers, whatever each library answers.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                    | @sdxc/user-agent | ua-parser-js 2.0.11 | bowser 2.15.1 | detect-browser 5.3.0 | isbot 5.2.5 |
| ---------------------------- | ---------------: | ------------------: | ------------: | -------------------: | ----------: |
| parse 5,000 headers          |        2.3 (3.0) |         59.5 (63.7) |   16.3 (17.6) |            3.9 (4.4) |             |
| check 5,000 headers for bots |      0.78 (0.81) |                     |               |                      |   4.0 (4.1) |

| Node 26.15.0                 | @sdxc/user-agent | ua-parser-js 2.0.11 | bowser 2.15.1 | detect-browser 5.3.0 | isbot 5.2.5 |
| ---------------------------- | ---------------: | ------------------: | ------------: | -------------------: | ----------: |
| parse 5,000 headers          |        2.5 (2.9) |       120.7 (130.2) |   18.9 (20.0) |            5.4 (5.8) |             |
| check 5,000 headers for bots |        1.1 (1.1) |                     |               |                      |   5.9 (6.1) |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published,
written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one
release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no
compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/user-agent": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
