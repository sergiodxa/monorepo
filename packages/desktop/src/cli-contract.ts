/**
 * The `sdxc-desktop` command line as a contract: `build` bundles a server entry, its
 * browser assets and the Swift host into a macOS `.app`. Help, usage errors and the
 * handler's typed `ctx.arguments` and `ctx.flags` all come from this declaration.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { argument, command, commands, flag } from "@sdxc/cli";
import * as s from "remix/data-schema";

/** Every command `sdxc-desktop` takes. */
export const DESKTOP_COMMANDS = commands({
	description: "sdxc-desktop — run a Remix fetch router as a native macOS app inside WebKit",
	build: command({
		description:
			"Build <out>/<name>.app from a server entry that calls serve(). Needs macOS with the Xcode command line tools, and bun on PATH.",
		arguments: {
			server: argument(s.string(), {
				description: "The server entry, the module that calls serve() from @sdxc/desktop",
			}),
		},
		flags: {
			name: flag.string("name", {
				required: true,
				valueName: "name",
				description: "The app's name: the window title, the menu and the .app folder",
			}),
			identifier: flag.string("identifier", {
				valueName: "id",
				description: "The bundle identifier. Defaults to dev.sdxc.desktop.<name>",
			}),
			client: flag
				.string("client", {
					valueName: "file",
					description: "A browser entry, bundled into /assets/ with its chunks; repeatable",
				})
				.multiple(),
			stylesheet: flag
				.string("stylesheet", {
					valueName: "file",
					description: "A stylesheet, bundled into /assets/ with its imports; repeatable",
				})
				.multiple(),
			public: flag.string("public", {
				valueName: "dir",
				description: "A folder copied into /assets/ as it is",
			}),
			out: flag.string("out", {
				default: "dist",
				valueName: "dir",
				description: "Where the .app is written",
			}),
			version: flag.string("app-version", {
				default: "0.0.1",
				valueName: "version",
				description: "The version Finder shows",
			}),
			json: flag.boolean("json", {
				description: "Print the result as JSON: { app, executable, name, identifier }",
			}),
		},
		examples: [
			"build bootstrap/server.ts --name Notes",
			"build bootstrap/server.ts --name Notes --client bootstrap/browser.ts --stylesheet resources/app.css",
		],
	}),
});
