---
title: Read environment variables
description: Read the environment variables the app was launched with, one at a time or checked against a schema into a typed, synchronous config.
section:
    title: macOS APIs
    order: 4.85
group:
    title: System and devices
    order: 3
order: 12
lastUpdated: 2026-12-07
outcomes:
    - "How to read one launch variable with a fallback, or list them all"
    - "How to check the whole environment against a schema and read it typed and synchronously"
    - "How to pass variables to the app during development, and which ones an app opened from Finder sees"
---

The `env` module reads the environment variables the app's host process was launched with. They
are read from Swift once and answered from memory after that, read like a `Map`, and `env.parse()`
checks them against a schema and answers a typed copy you read synchronously. This guide builds a
config for a notes app that points at a staging API during development.

```bash
npm add @sdxc/desktop @sdxc/result
```

An app opened from Finder or the Dock gets launchd's environment, never your shell profile's, so a
variable you `export` in `~/.zshrc` reaches the app only when you launch it from that shell, such
as with `open dist/Notes.app` or `sdxc-desktop dev`. Treat every variable as optional with a
production default. In the server bundle, `process.env` holds only what the build defined; `env`
is where the launch environment lives.

## Read one variable

`env.get(name)` answers the value, or `undefined` when the variable is unset; pass a fallback as
the second argument and the answer is always a string. `env.has(name)` answers whether the
variable is set, an empty value included:

```typescript {% title="app/initializers/api.ts" %}
import * as env from "@sdxc/desktop/macos/env";
import { isFailure } from "@sdxc/result";

export async function apiBaseURL(): Promise<URL> {
	let base = await env.get("NOTES_API_URL", "https://api.example.com");
	if (isFailure(base)) return new URL("https://api.example.com");
	return new URL(base.data);
}
```

## List every variable

`env.keys()`, `env.values()` and `env.entries()` answer the names, the values and `[name, value]`
pairs in the same order, and `env.size()` how many variables are set. `entries()` goes straight
into `Object.fromEntries` or `new Map`:

```typescript {% title="app/http/controllers/debug-env.ts" %}
import * as env from "@sdxc/desktop/macos/env";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.debugEnv, async () => {
	let entries = await env.entries();
	if (isFailure(entries))
		return new Response(entries.error.message, { status: 500 });
	let notes = entries.data.filter(([name]) => name.startsWith("NOTES_"));
	return Response.json(Object.fromEntries(notes));
});
```

## Check the environment against a schema

`env.parse(schema)` checks the whole environment object against any Standard Schema validator,
such as one from `remix/data-schema`, and answers an `Env` of what the schema output: coerced
values, defaults and only the keys it keeps. A rejected environment fails with `invalid`, its
message listing every issue. The `Env` reads synchronously with `get`, `has`, `keys`, `values`,
`entries` and `size`, each typed by the schema:

```typescript {% title="app/initializers/config.ts" %}
import * as env from "@sdxc/desktop/macos/env";
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import * as coerce from "remix/data-schema/coerce";

const ConfigSchema = s.object({
	NOTES_API_URL: s.defaulted(s.string(), "https://api.example.com"),
	NOTES_SYNC_SECONDS: s.defaulted(coerce.number(), 300),
	NOTES_LOG_LEVEL: s.defaulted(s.enum_(["debug", "info", "warn"]), "info"),
});

export async function syncInterval(): Promise<number> {
	let config = await env.parse(ConfigSchema);
	if (isFailure(config)) return 300_000;
	return config.data.get("NOTES_SYNC_SECONDS") * 1000;
}
```

`remix/data-schema` strips the keys an object schema leaves out, so the parsed `Env` holds only
your app's settings and none of the rest of the launch environment.

## Failures

| Code          | Means for the caller                                                          |
| ------------- | ----------------------------------------------------------------------------- |
| `unavailable` | The code runs outside the app, such as in a test or a browser                 |
| `invalid`     | `parse()`'s schema rejected the environment; the message lists every issue    |
| `bridge`      | The call never reached Swift; a failed first read is retried on the next call |

## Pattern: A typed config read once at startup

Parse the environment when the server starts and hand the typed `Env` to the rest of the app, so
every later read is synchronous and a bad value shows its message in the window instead of a broken page.

```typescript {% title="app/initializers/config.ts" %}
import type { NativeError } from "@sdxc/desktop/macos";
import type { Env } from "@sdxc/desktop/macos/env";
import type { Result } from "@sdxc/result";
import type { InferOutput } from "remix/data-schema";

import * as env from "@sdxc/desktop/macos/env";
import * as s from "remix/data-schema";
import * as coerce from "remix/data-schema/coerce";

const ConfigSchema = s.object({
	NOTES_API_URL: s.defaulted(s.string(), "https://api.example.com"),
	NOTES_SYNC_SECONDS: s.defaulted(coerce.number(), 300),
	NOTES_OFFLINE: s.defaulted(coerce.boolean(), false),
});

export type Config = Env<InferOutput<typeof ConfigSchema>>;

export async function loadConfig(): Promise<Result<Config, NativeError>> {
	return env.parse(ConfigSchema);
}
```

```typescript {% title="bootstrap/server.ts" %}
import { serve } from "@sdxc/desktop";
import { isFailure } from "@sdxc/result";

import { loadConfig } from "~/app/initializers/config";
import { createWebRouter } from "~/app/initializers/router";

let config = await loadConfig();

serve(
	isFailure(config)
		? { fetch: async () => new Response(config.error.message, { status: 500 }) }
		: createWebRouter({ apiURL: config.data.get("NOTES_API_URL") }),
);
```

## Where to go next

Read the Mac itself with [Read the Mac's system facts](/pkg/desktop/guides/macos/os), and run tools with
the same environment plus your own variables with
[Run command-line tools](/pkg/desktop/guides/macos/process).
