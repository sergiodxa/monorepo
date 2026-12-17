---
title: Check uploads for known abuse material
description: Compare every uploaded picture with a database of known child abuse material before you store it, and decide what happens on a match and on an outage.
section:
    title: Security
    order: 6.5
order: 11
lastUpdated: 2026-12-17
outcomes:
    - "How to check a picture before it is stored"
    - "What to do on a match, and when nobody could check"
    - "How to ship the code before your account is approved"
---

An app that stores pictures from strangers can be used to share child abuse material. Services
that fight it keep databases of the files they know, and compare yours with them.
[`@sdxc/media-safety`](/pkg/media-safety) asks one of those services about each upload.

The check finds files that are already known. A new picture is in no database, so people still
need a way to report what they see.

```bash
npm add @sdxc/logger @sdxc/media-safety @sdxc/result
```

## Get an account

[Arachnid Shield](https://projectarachnid.com/en/api/accounts/register/) is free. You apply,
tell them what your app does, and they send a username and a password. That takes time, so build
the rest first and leave the check off until both values are set:

```typescript {% title="app/initializers/media-safety.ts" %}
import type { MediaSafety } from "@sdxc/media-safety";

import { ArachnidShield } from "@sdxc/media-safety/providers/arachnid-shield";
import { env } from "cloudflare:workers";

export function createMediaSafety(): MediaSafety | null {
	let { SHIELD_USERNAME: username, SHIELD_PASSWORD: password } = env;
	if (!username || !password) return null;
	return new ArachnidShield({ username, password });
}
```

## Check before you store

Scan the bytes exactly as they arrived, before resizing or encoding them again:

```typescript {% title="app/services/accept-picture.ts" %}
import type { MediaSafety } from "@sdxc/media-safety";

import { currentLog } from "@sdxc/logger";
import { failure, isFailure, success } from "@sdxc/result";

export async function acceptPicture(
	safety: MediaSafety,
	data: Uint8Array,
	type: string,
) {
	let scan = await safety.scan({ data, type });

	if (isFailure(scan)) {
		currentLog()?.set({ picture: { unchecked: scan.error.code } });
		return failure(
			new Error("We could not check this picture. Try again in a moment."),
		);
	}

	let { match, sha256 } = scan.data;
	if (match) {
		currentLog()?.set({ picture: { sha256, matched: match.providerCategory } });
		return failure(new Error("This picture cannot be used. Choose another one."));
	}

	return success(data);
}
```

Three things happen here:

- **A match is refused.** The log keeps the digest and the category, never the picture, and the
  person is told only that it cannot be used.
- **A failed check is not a pass.** The service may be down, so the person is asked to try again.
- **Everything else is accepted.** `match` is `null` when the file is not a known one.

> [!WARNING]
> Many countries require a report when known material is found, and have rules about what you may
> keep. Read the rules of yours before you turn the check on.

## Test it without a harmful file

`MemoryMediaSafety` reports a match for any bytes when you ask it to:

```typescript {% title="app/services/accept-picture.test.ts" %}
import { MemoryMediaSafety } from "@sdxc/media-safety/providers/memory";
import { isFailure } from "@sdxc/result";
import { expect, test } from "vitest";

import { acceptPicture } from "./accept-picture";

test("refuses a known picture, and one nobody could check", async () => {
	let safety = new MemoryMediaSafety().matchNext().failNext("unavailable");
	let picture = new Uint8Array([1, 2, 3]);

	expect(isFailure(await acceptPicture(safety, picture, "image/png"))).toBe(true);
	expect(isFailure(await acceptPicture(safety, picture, "image/png"))).toBe(true);
	expect(isFailure(await acceptPicture(safety, picture, "image/png"))).toBe(false);
});
```

## Where to go next

- [Protect forms from bots and abuse](/docs/identity-and-security/protect-forms): keep automated
  uploads away from the check.
- [Fetch URLs a stranger chose](/docs/identity-and-security/fetch-untrusted-urls): for a picture
  that arrives as an address.
