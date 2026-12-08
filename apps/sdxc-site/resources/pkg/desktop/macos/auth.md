---
title: Confirm the user with Touch ID
description: Ask for Touch ID, Optic ID or the account password before a page or an action runs, and remember the pass for a few minutes.
section:
    title: macOS APIs
    order: 4.85
group:
    title: System and devices
    order: 3
order: 20
lastUpdated: 2026-12-07
outcomes:
    - "How to put a Touch ID check in front of a route with `auth.guard()`"
    - "How to verify the user from a handler and reuse the pass with `maxAge` and `scope`"
    - "How to lock again, and react when the enrolled fingers change"
---

`@sdxc/desktop/macos/auth` asks the person at the Mac to confirm with Touch ID, Optic ID or, when
you allow it, the account password. The host remembers each pass by scope for the whole app, so
every window and the server share it. This guide puts a private notes page behind Touch ID and
adds a Lock button.

```bash
npm add @sdxc/desktop @sdxc/result
```

The module needs nothing in the config: no permission, no capability.

## Find out which sensor the Mac has

`auth.sensor()` answers `"touchID"`, `"opticID"` or `null` when the Mac has no sensor enrolled. Use
it for a button's label, and offer the password where there is no sensor:

```typescript {% title="app/http/controllers/vault-intro.tsx" %}
import * as auth from "@sdxc/desktop/macos/auth";
import { isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.vaultIntro, async () => {
	let sensor = await auth.sensor();
	let label = "Unlock with your password";
	if (isSuccess(sensor) && sensor.data === "touchID")
		label = "Unlock with Touch ID";
	if (isSuccess(sensor) && sensor.data === "opticID")
		label = "Unlock with Optic ID";
	return Response.json({ label });
});
```

A sensor locked after too many failed attempts still answers here; `verify` then fails with
`locked`.

## Verify before an action

`auth.verify(reason, options)` shows the system prompt and succeeds once the user passes. macOS
shows the reason after "<App> is trying to", so write it as the rest of that sentence. Pass the
request's signal, so leaving the page closes the prompt:

```typescript {% title="app/http/controllers/vault-export.ts" %}
import * as auth from "@sdxc/desktop/macos/auth";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { exportVault } from "~/app/services/vault";
import routes from "~/routes/web";

export default createAction(routes.vaultExport, async ({ request }) => {
	let verified = await auth.verify("export your private notes", {
		password: true,
		signal: request.signal,
	});
	if (isFailure(verified)) {
		return new Response(verified.error.message, { status: 401 });
	}
	return exportVault();
});
```

| Option     | What it does                                                                        |
| ---------- | ----------------------------------------------------------------------------------- |
| `password` | Lets the user type the account password, which also works on a Mac without a sensor |
| `maxAge`   | Milliseconds a pass stays good; within them `verify` succeeds without a prompt      |
| `scope`    | The name a pass is kept under; only a check with the same scope reuses it           |
| `signal`   | Closes the prompt when aborted, and `verify` fails with `aborted`                   |

Without `scope`, the reason is the scope. A pass with `password` allowed satisfies only checks
that allow the password too, and every check prompts again after the enrolled fingers or face
change.

## Guard a route

`auth.guard(options)` is middleware that runs `verify` before every request it guards, with the
request's signal. A request that does not pass never reaches the handler. Give it a `maxAge`, so the
page's own form posts reuse the check:

```typescript {% title="app/http/controllers/vault.tsx" %}
import * as auth from "@sdxc/desktop/macos/auth";
import { createAction } from "remix/router";

import { readPrivateNote } from "~/app/models/private-note";
import routes from "~/routes/web";

export default createAction(routes.vault, {
	middleware: [
		auth.guard({
			reason: "show your private note",
			scope: "vault",
			password: true,
			maxAge: 5 * 60_000,
		}),
	],
	async handler() {
		return Response.json({ note: await readPrivateNote() });
	},
});
```

A failed check answers a plain-text 401 naming the failure. `onFailure(context, error)` answers
something else, such as a redirect home; a request that went away mid-check skips it, so it only
runs for someone still waiting.

## Lock again

`auth.forget(scope)` drops the passes under one scope, and `auth.forget()` with no scope drops every
pass, so the next `verify` prompts whatever its `maxAge`. `auth.verifiedAt(scope)` answers when the
scope last passed as a `Date`, or `null` since launch or `forget`:

```typescript {% title="app/http/controllers/vault-lock.ts" %}
import * as auth from "@sdxc/desktop/macos/auth";
import { isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.vaultLock, async () => {
	let at = await auth.verifiedAt("vault");
	let wasOpen = isSuccess(at) && at.data !== null;
	await auth.forget("vault");
	return Response.json({ locked: true, wasOpen });
});
```

A Lock item in the app's menu calls `auth.forget()` with no scope, so every private page asks again.

## Failures

| Code          | What it means for you                                                                    |
| ------------- | ---------------------------------------------------------------------------------------- |
| `cancelled`   | The user dismissed the prompt; leave things as they were                                 |
| `aborted`     | Your signal fired, usually because the page went away; nobody reads the answer           |
| `locked`      | The sensor is locked after failed attempts and the password was not allowed              |
| `unavailable` | The Mac has no sensor and the password was not allowed, or the code runs outside the app |
| `failed`      | Anything else; show the message                                                          |

## Pattern: Drop secrets after an enrollment change

`auth.hasChanged()` answers whether the enrolled fingers or face changed since the last pass, kept
across launches. When someone adds a finger, forget what the old pass unlocked and sign the app out
of its private area:

```typescript {% title="app/services/enrollment.ts" %}
import * as auth from "@sdxc/desktop/macos/auth";
import * as keychain from "@sdxc/desktop/macos/keychain";
import { isFailure } from "@sdxc/result";

const VAULT = keychain.createStorage({ service: "com.example.notes.vault" });

export async function checkEnrollment(): Promise<"unchanged" | "reset"> {
	let changed = await auth.hasChanged();
	if (isFailure(changed) || !changed.data) return "unchanged";
	await auth.forget();
	await VAULT.clear();
	return "reset";
}
```

Run it once at launch, before the router serves the first page; `hasChanged()` answers `false`
again once a check passes with the new enrollment.

## Pattern: Send a cancelled check home with a notice

A guard's `onFailure` decides what a refused check answers. Redirect a cancelled prompt home, and
answer anything else with a page that says why:

```typescript {% title="app/http/middleware/vault-check.ts" %}
import type { Middleware } from "remix/router";

import * as auth from "@sdxc/desktop/macos/auth";
import { createRedirectResponse } from "remix/response/redirect";

import routes from "~/routes/web";

export function vaultCheck(): Middleware {
	return auth.guard({
		reason: "show your private note",
		scope: "vault",
		password: true,
		maxAge: 5 * 60_000,
		onFailure(_context, error) {
			if (error.code === "cancelled")
				return createRedirectResponse(routes.home.href());
			return new Response(`The vault stayed locked: ${error.message}`, {
				status: 403,
				headers: { "Content-Type": "text/plain; charset=utf-8" },
			});
		},
	});
}
```

## Where to go next

[Keep secrets in the keychain](/pkg/desktop/guides/macos/keychain) puts the same check in front of every
read, and [Store data](/pkg/desktop/guides/store-data) shows where each kind of data belongs.
