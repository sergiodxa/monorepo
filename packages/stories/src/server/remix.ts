/**
 * The app's own copy of Remix. Stories are rendered and hydrated with it, whichever copy this
 * package was installed with, because a component's context and styles only work with the
 * runtime its module imported.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { realpathSync } from "node:fs";
import { dirname } from "node:path";

import type { renderToStream } from "@remix-run/component/server";
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import { toError } from "./project.js";

/** What rendering needs from one copy of Remix. */
export interface RemixRuntime {
	renderToStream: typeof renderToStream;
	/** Absolute path of the module whose `run` hydrates what this copy rendered. */
	clientPath: string;
}

/**
 * Loads the copy of Remix that modules in `folder` get, through `remix` in an app and through
 * `@remix-run/component` in a package that depends on it directly.
 */
export async function loadRemix(folder: string): Promise<Result<RemixRuntime, Error>> {
	try {
		let component = resolveComponent(folder);
		let server: { renderToStream: typeof renderToStream } = await import(
			Bun.resolveSync("@remix-run/component/server", component)
		);
		return success({
			renderToStream: server.renderToStream,
			clientPath: realpathSync(Bun.resolveSync("@remix-run/component", component)),
		});
	} catch (thrown) {
		return failure(
			new Error(`Remix v3 is not installed in ${folder}: ${toError(thrown).message}`, {
				cause: thrown,
			}),
		);
	}
}

/** The folder `@remix-run/component` resolves from: `remix`'s own when the app installs that. */
function resolveComponent(folder: string): string {
	try {
		return dirname(realpathSync(Bun.resolveSync("remix/component", folder)));
	} catch {
		return folder;
	}
}
