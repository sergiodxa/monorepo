---
title: Ship your app
description: Sign a universal build with Developer ID, package it as a DMG and a zip, notarize it, deliver updates from a JSON feed, or build, package and upload a sandboxed build to the Mac App Store.
section:
    title: Desktop apps
    order: 4.8
order: 14
lastUpdated: 2026-12-06
outcomes:
    - "How to sign, package and notarize a build people download from your site"
    - "How to publish an update feed and install updates from inside the app"
    - "What an App Store build changes, and how to package and upload it"
---

A build on your Mac runs there; a build other people run must be signed with your Developer ID
and notarized by Apple, or macOS refuses to open it. `sdxc-desktop` covers every step from the
project: build, package, notarize, and for the Mac App Store, package and upload. This guide ships
Notes both ways and keeps the downloaded copy up to date.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Sign a release build

Set the version in the config, then build for both Apple silicon and Intel Macs and sign with
your Developer ID Application certificate:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	version: "1.0.0",
	icon: "icon.png",
	copyright: "© 2026 Example Inc.",
	category: "public.app-category.productivity",
	updateFeed: "https://notes.example.com/updates.json",
});
```

```bash
npx sdxc-desktop build bootstrap/server.ts --config config/app.ts --client bootstrap/browser.ts \
	--stylesheet resources/app.css --universal \
	--sign "Developer ID Application: Example Inc. (ABCDE12345)"
```

A real identity signs with a secure timestamp and the hardened runtime, which notarization
requires. `--app-version` overrides the config's version for a one-off build.

## Package and notarize

`package` wraps the app in `Notes-1.0.0.dmg`, which opens on the app beside an Applications
shortcut, and `Notes-1.0.0.zip`, for notarization and the update feed. `notarize` submits a file to
Apple, waits for the verdict and staples the ticket to the disk image:

```bash
xcrun notarytool store-credentials notary
npx sdxc-desktop package dist/Notes.app --out release --json
npx sdxc-desktop notarize release/Notes-1.0.0.dmg --keychain-profile notary
```

`store-credentials` saves your Apple ID, team and app-specific password in the keychain once, under
the profile name `notary`. In CI, pass `--apple-id`, `--team-id` and `--password-env` with the name
of the variable holding the password instead. A rejection exits 1 and prints the `xcrun notarytool
log` command that explains it.

`package --json` prints the zip's path, SHA-256 and size, which the update feed needs.

## Deliver updates

`updateFeed` names a JSON file you publish over HTTPS for each release, pointing at the zip:

```json {% title="updates.json" %}
{
	"version": "1.1.0",
	"notes": "Notes can now be pinned.",
	"url": "https://notes.example.com/releases/Notes-1.1.0.zip",
	"sha256": "9f2c4b7e…",
	"minimumSystemVersion": "14.0"
}
```

`updates.check()` compares the feed's `version` with the running build, and `updates.install()`
downloads the zip, verifies its SHA-256 and its code signature, swaps the app in place and
relaunches into it:

```typescript {% title="app/services/updates.ts" %}
import * as updates from "@sdxc/desktop/macos/updates";
import { isFailure } from "@sdxc/result";

export async function newerVersion(): Promise<string | null> {
	let found = await updates.check();
	if (isFailure(found) || !found.data.available) return null;
	return found.data.version;
}
```

Call `updates.install()` from the button that offers the update. Progress arrives as `update`
events, `downloading` with the bytes received, then `verifying`, `ready` right before the relaunch,
or `failed` with a message.

> [!IMPORTANT]
> `install()` accepts only a build signed by the same team as the running app, so a feed someone
> else controls cannot replace it. A feed whose `minimumSystemVersion` is later than the Mac's
> macOS counts as no update, so older Macs stay on the last build they can run.

## Build for the Mac App Store

An App Store build runs in the App Sandbox, embeds your provisioning profile and signs with your
Apple Distribution certificate. Its config needs a `category`, and leaves out `widgets` and
`updateFeed`, since the App Store installs updates:

```bash
npx sdxc-desktop build bootstrap/server.ts --config config/app.ts --client bootstrap/browser.ts \
	--stylesheet resources/app.css --universal --app-store --profile Notes.provisionprofile
npx sdxc-desktop package dist/Notes.app --pkg --out release
npx sdxc-desktop upload release/Notes-1.0.0.pkg --api-key ABC123DEF4 --api-issuer 69a6de7e-0000-0000-0000-000000000000
```

`package --pkg` writes a signed installer package, as App Store Connect takes it, signed with the
keychain's Mac App Store installer certificate unless `--installer-sign` names one. `upload` sends
it for TestFlight and App Review, reading the API key from
`~/.appstoreconnect/private_keys/AuthKey_<id>.p8`; `--apple-id` with `--password-env` or
`--keychain-item` works too.

The profile must grant everything the config asks for: the App ID services behind `capabilities`,
and Keychain Sharing for each of `keychainGroups`, the access groups the app shares keychain items
through, which `build` signs as `<team>.<name>`.

> [!NOTE]
> In the sandbox the app reaches the network, the files the user picks or drops, `~/Downloads`
> and the permissions it declares, and it may listen on the loopback port its pages load from. Its
> data folder, and with it the SQLite databases, the pages' cookies and `~` in `files` paths, moves
> to `~/Library/Containers/<identifier>/Data`. Set `sandbox: true` in the config to try a direct
> build under the same rules.

## Smoke-test the build

`DESKTOP_SMOKE` runs a script in the window after every document load and saves a PNG of each page,
so CI can check the real app end to end. Remix's client navigation loads no document, so a script
that clicks through the app runs once. It defines `globalThis.__desktopSmoke`, called with the
load's number; a string starting with `"fail"` quits with status 1, and `"done"` quits with 0 once
the host has also checked that the loopback server refuses requests from outside the app's windows:

```javascript {% title="app/test/smoke.js" %}
globalThis.__desktopSmoke = async (load) => {
	if (load === 1) return document.title === "Notes" ? "done" : "fail: wrong page";
};
```

```bash
DESKTOP_SMOKE=app/test/smoke.js dist/Notes.app/Contents/MacOS/Notes
```

## Test the update check

```typescript {% title="app/services/updates.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { expect, test } from "vitest";

import { newerVersion } from "~/app/services/updates";

test("offers the feed's newer version", async () => {
	let native = stubNative({
		"updates.check": {
			value: {
				available: true,
				version: "1.1.0",
				url: "https://notes.example.com/u.zip",
				sha256: "9f2c",
			},
		},
	});

	expect(await newerVersion()).toBe("1.1.0");
	native.restore();
});

test("answers null outside the app", async () => {
	expect(await newerVersion()).toBeNull();
});
```

## Where to go next

- [Build your first Mac app](/pkg/desktop/guides/first-app) — the build and dev commands this guide
  extends.
- [Power, displays and crash reports](/pkg/desktop/guides/power-screens-and-crashes) — collect
  crash reports from the builds you ship.
- [`@sdxc/desktop`](/pkg/desktop) — every command and flag of `sdxc-desktop`.
