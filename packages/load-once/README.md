# @sdxc/load-once

Load a value once and share it between requests, even when the one that started ends early.

## Installation

```sh
npm add @sdxc/load-once
```

## Usage

### Share one load

```typescript
import { loadOnce } from "@sdxc/load-once";

const plans = loadOnce(async () => {
	let response = await fetch("https://api.example.com/plans");
	return (await response.json()) as Plan[];
});

let all = await plans();
```

A hundred requests arriving together make one `fetch`. Later calls get the value it left, and a load that fails is tried again by the next call.

### Why not keep the promise

```typescript
let loading: Promise<Plan[]> | undefined;

function plans() {
	return (loading ??= fetchPlans());
}
```

On Cloudflare Workers, a promise belongs to the request that created it. When that visitor leaves before `fetchPlans()` finishes, every later caller fails with "This promise was created by a request that has since ended", until the instance is replaced. `loadOnce` notices the lost load and starts another.

### Keep only some values

```typescript
const roster = loadOnce(() => fetchRoster(), {
	keep: (result) => result.status === "success",
});
```

A value that is not kept still answers everyone who was waiting for it, and the next call loads again.

## API

### `loadOnce<T>(load: () => T | Promise<T>, options?: LoadOnceOptions<T>): LoadOnce<T>`

Wraps `load`, which runs on the first call. Create it where it outlives a request, such as at module level or on a long-lived instance. `load` may run a second time when a request ends halfway, so it must be safe to repeat.

### `LoadOnce<T>`

- `value(): Promise<T>` answers the value, and rejects with whatever `load` throws.
- `value.set(next)` puts a value obtained elsewhere in place.
- `value.clear()` forgets the value, so the next call loads again. Callers already waiting keep their load.

### `LoadOnceOptions<T>`

- `keep?: (value: T) => boolean` decides whether a loaded value stays. Every value does by default.

## Pattern: Import a module on first use

```typescript
import { loadOnce } from "@sdxc/load-once";

const renderer = loadOnce(async () => (await import("./renderer.js")).default);

export async function renderInvoice(invoice: Invoice) {
	let render = await renderer();
	return render(invoice);
}
```

## Pattern: Read a secret once

```typescript
import { loadOnce } from "@sdxc/load-once";
import { env } from "cloudflare:workers";

const apiKey = loadOnce(() => env.API_KEY.get());

export async function charge(body: string) {
	return fetch("https://api.example.com/charges", {
		method: "POST",
		headers: { authorization: `Bearer ${await apiKey()}` },
		body,
	});
}
```

## Pattern: Share concurrent work without keeping it

```typescript
import { loadOnce } from "@sdxc/load-once";

const status = loadOnce(() => checkStatus(), { keep: () => false });
```

Calls that overlap share one check, and a call after it finished makes a new one.

## Pattern: One value per key

```typescript
import type { LoadOnce } from "@sdxc/load-once";

import { loadOnce } from "@sdxc/load-once";

const catalogs = new Map<string, LoadOnce<Catalog>>();

export function catalog(locale: string) {
	let found = catalogs.get(locale);
	if (found === undefined) {
		found = loadOnce(() => fetchCatalog(locale));
		catalogs.set(locale, found);
	}
	return found();
}
```

The map grows with its keys, so use it for a known set such as locales.

## Pattern: Refresh a value after changing it

```typescript
import { loadOnce } from "@sdxc/load-once";

const settings = loadOnce(() => readSettings());

export async function saveSettings(next: Settings) {
	await writeSettings(next);
	settings.set(next);
}
```

Each instance of a Worker holds its own value, so others keep the previous one until they are replaced.

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/load-once": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
