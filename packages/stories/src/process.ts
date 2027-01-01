/**
 * What runs under Bun on behalf of the command line, which may itself run on Node: `serve`
 * starts the stories server, and `check`, `screenshot` and `diff` print a report as JSON. The working
 * directory is the app's folder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { watch } from "node:fs";

import { checkStories } from "./server/check.js";
import { diffStories } from "./server/diff.js";
import { fingerprintStories } from "./server/fingerprint.js";
import { listen } from "./server/listen.js";
import { takeScreenshots } from "./server/screenshot.js";

/** Serves until the process ends; Bun's `--watch` restarts it when a file it imported changes. */
function serve(port: number) {
	let { origin, reloadPages } = listen(process.cwd(), port);
	watch(process.cwd(), { recursive: true }, (event, path) => {
		if (event === "rename" && path?.endsWith(".stories.tsx")) reloadPages();
	});
	process.stdout.write(`Stories at ${origin}\n`);
}

/** Views may log while they load and render, and the report has to be all there is on stdout. */
async function printReport(make: () => Promise<unknown>) {
	console.log = console.error;
	await Bun.write(Bun.stdout, JSON.stringify(await make()));
	process.exit(0);
}

let [mode, option = ""] = process.argv.slice(2);

if (mode === "check") {
	await printReport(() => checkStories(process.cwd()));
} else if (mode === "fingerprint") {
	await printReport(() => fingerprintStories(process.cwd(), JSON.parse(option)));
} else if (mode === "diff") {
	await printReport(() => diffStories(process.cwd(), JSON.parse(option)));
} else if (mode === "screenshot") {
	await printReport(() => takeScreenshots(process.cwd(), JSON.parse(option)));
} else {
	try {
		serve(Number(option));
	} catch (thrown) {
		let isTaken = thrown instanceof Error && "code" in thrown && thrown.code === "EADDRINUSE";
		if (!isTaken) throw thrown;
		process.stderr.write(`Port ${option} is taken. Pick another one with --port.\n`);
		process.exit(1);
	}
}
