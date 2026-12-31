/**
 * What runs under Bun on behalf of the command line, which may itself run on Node: `serve`
 * starts the stories server and `check` prints a report of every story as JSON. The working
 * directory is the app's folder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { watch } from "node:fs";

import { RELOAD_PATH } from "./browser/names.js";
import { checkStories } from "./server/check.js";
import { StoriesServer } from "./server/server.js";

/** The channel every open page listens on. */
const PAGES = "pages";

/** Serves until the process ends; Bun's `--watch` restarts it when a file it imported changes. */
function serve(port: number) {
	let stories = new StoriesServer(process.cwd());
	let server = Bun.serve({
		hostname: "127.0.0.1",
		port,
		idleTimeout: 0,
		fetch(request, bun) {
			if (new URL(request.url).pathname === RELOAD_PATH && bun.upgrade(request)) return undefined;
			return stories.fetch(request);
		},
		websocket: {
			open(socket) {
				socket.subscribe(PAGES);
			},
			message() {},
		},
	});
	watch(process.cwd(), { recursive: true }, (event, path) => {
		if (event === "rename" && path?.endsWith(".stories.tsx")) server.publish(PAGES, "changed");
	});
	process.stdout.write(`Stories at http://localhost:${server.port}\n`);
}

let [mode, port] = process.argv.slice(2);

if (mode === "check") {
	/** Views may log while they render, and the report has to be all there is on stdout. */
	console.log = console.error;
	process.stdout.write(JSON.stringify(await checkStories(process.cwd())));
	process.exit(0);
} else {
	try {
		serve(Number(port));
	} catch (thrown) {
		let isTaken = thrown instanceof Error && "code" in thrown && thrown.code === "EADDRINUSE";
		if (!isTaken) throw thrown;
		process.stderr.write(`Port ${port} is taken. Pick another one with --port.\n`);
		process.exit(1);
	}
}
