---
title: Read the Mac's system facts
description: Read the macOS version, architecture, model, processors, memory, load, host names and the user the app runs as, with the names node:os uses.
section:
    title: macOS APIs
    order: 4.85
group:
    title: System and devices
    order: 3
order: 11
lastUpdated: 2026-12-07
outcomes:
    - "How to read the macOS version, architecture and Mac model for an About page or a bug report"
    - "How to read memory, processors and load to size background work"
    - "How to find the user's home and temporary folders and the names the Mac goes by"
---

The `os` module answers what `node:os` would on a server, read from Swift because the server
bundle runs in WebKit. Facts fixed for the app's life are read once and kept in memory, and host
names, processors, memory and load are read live on every call. This guide builds a "Copy system
info" route for a bug report.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Read the system

`os.macosVersion()` answers the version people see, as `major.minor.patch` (`"15.2.0"`).
`os.release()` and `os.version()` answer the kernel's release (`"24.2.0"`) and build line, and
`os.platform()` and `os.type()` always answer `"darwin"` and `"Darwin"`, so code shared with Node
keeps working:

```typescript {% title="app/http/controllers/about.ts" %}
import * as os from "@sdxc/desktop/macos/os";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.about, async () => {
	let [version, arch, model] = await Promise.all([
		os.macosVersion(),
		os.arch(),
		os.model(),
	]);
	if (isFailure(version))
		return new Response(version.error.message, { status: 500 });
	if (isFailure(arch)) return new Response(arch.error.message, { status: 500 });
	if (isFailure(model)) return new Response(model.error.message, { status: 500 });
	return Response.json({ macos: version.data, arch: arch.data, model: model.data });
});
```

`os.arch()` answers the architecture the app's code runs as, `arm64` or `x64`, and `x64` for an
Intel build under Rosetta. `os.machine()` answers what the kernel reports for the process,
`arm64` or `x86_64`. `os.model()` answers the model identifier, such as `"Mac15,8"`.

## Memory, processors and load

`os.totalmem()` answers the installed memory in bytes, and `os.freemem()` the bytes macOS can hand
out now: unused memory plus what it reclaims on demand, which is the figure to compare against.
`os.availableParallelism()` answers how many processors the app can run work on at once, and
`os.cpus()` each logical processor with its `model`, `speed` (MHz, `0` on Apple silicon) and the
milliseconds it spent in each mode. `os.loadavg()` answers the 1, 5 and 15 minute load averages,
and `os.uptime()` the seconds since the Mac started:

```typescript {% title="app/services/workers.ts" %}
import * as os from "@sdxc/desktop/macos/os";
import { isFailure } from "@sdxc/result";

export async function workerCount(): Promise<number> {
	let [parallelism, load] = await Promise.all([
		os.availableParallelism(),
		os.loadavg(),
	]);
	if (isFailure(parallelism)) return 1;
	let busy = isFailure(load) ? 0 : Math.floor(load.data[0]);
	return Math.max(1, parallelism.data - busy);
}
```

## Folders, names and the user

`os.homedir()` and `os.tmpdir()` answer the home and temporary folders the app sees, which are its
container's when the app runs in the App Sandbox. `os.userInfo()` answers the `username`, `uid`,
`gid`, `shell` and the user's real `homedir`, the same inside the sandbox. `os.hostname()` answers
the network name (`"studio.local"`) and `os.computerName()` the name set in System Settings >
General > About:

```typescript {% title="app/services/device.ts" %}
import * as os from "@sdxc/desktop/macos/os";
import { isSuccess } from "@sdxc/result";

export async function deviceLabel(): Promise<string> {
	let name = await os.computerName();
	if (isSuccess(name)) return name.data;
	let host = await os.hostname();
	return isSuccess(host) ? host.data : "This Mac";
}
```

The app's own folders, such as its data and caches folders, are on the
[`app` module](/pkg/desktop/guides/macos/app).

## Failures

| Code          | Means for the caller                                                          |
| ------------- | ----------------------------------------------------------------------------- |
| `unavailable` | The code runs outside the app, such as in a test or a browser                 |
| `bridge`      | The call never reached Swift; a failed first read is retried on the next call |

## Pattern: Copy system info for a bug report

One route gathers what a support ticket needs and copies it, so the user pastes it into an email.

```typescript {% title="app/http/controllers/system-info.ts" %}
import type { NativeError } from "@sdxc/desktop/macos";

import * as app from "@sdxc/desktop/macos/app";
import * as clipboard from "@sdxc/desktop/macos/clipboard";
import * as os from "@sdxc/desktop/macos/os";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const GIGABYTE = 1024 ** 3;

function failed(error: NativeError): Response {
	return new Response(error.message, { status: 500 });
}

export default createAction(routes.systemInfo, async () => {
	let [info, version, arch, model, memory] = await Promise.all([
		app.info(),
		os.macosVersion(),
		os.arch(),
		os.model(),
		os.totalmem(),
	]);
	if (isFailure(info)) return failed(info.error);
	if (isFailure(version)) return failed(version.error);
	if (isFailure(arch)) return failed(arch.error);
	if (isFailure(model)) return failed(model.error);
	if (isFailure(memory)) return failed(memory.error);
	let report = [
		`${info.data.name} ${info.data.version} (${info.data.build})`,
		`macOS ${version.data} on ${model.data} (${arch.data})`,
		`${Math.round(memory.data / GIGABYTE)} GB memory`,
	].join("\n");
	let copied = await clipboard.writeText(report);
	if (isFailure(copied)) return new Response(copied.error.message, { status: 500 });
	return Response.json({ report });
});
```

## Where to go next

Read the launch environment with [Read environment variables](/pkg/desktop/guides/macos/env), check the
battery and thermal state with [Keep the Mac awake and read its power](/pkg/desktop/guides/macos/power), and
run command-line tools with [Run command-line tools](/pkg/desktop/guides/macos/process).
