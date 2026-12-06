/**
 * The server build against the real bundler: `node:async_hooks` resolves to the desktop
 * runtime, every await is rewritten, and the bundle run after the runtime script in a
 * context with only web APIs keeps two concurrent requests' stores apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createContext, runInContext } from "node:vm";

import { afterAll, describe, expect, test } from "vitest";

import { ASYNC_CONTEXT_SCRIPT, serverBundleStep, serverPage } from "./server-bundle.js";

/** An app whose two requests await timers, microtasks and a callback API in different orders. */
const ENTRY = `
import { AsyncLocalStorage } from "node:async_hooks";
import als from "async_hooks";

let requests = new AsyncLocalStorage();
let sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let native = (ms) => new Promise((resolve) => setTimeout(() => queueMicrotask(resolve), ms));

async function* rows(count) {
	for (let n = 0; n < count; n++) {
		await sleep(1);
		yield n;
	}
}

async function handle(id, delays) {
	let seen = [];
	for (let ms of delays) {
		await sleep(ms);
		seen.push(requests.getStore().id);
		await native(ms);
		seen.push(requests.getStore().id);
		try {
			await Promise.reject(new Error(id));
		} catch {
			seen.push(requests.getStore().id);
		}
	}
	for await (let _row of rows(2)) seen.push(requests.getStore().id);
	return seen;
}

globalThis.result = Promise.all([
	requests.run({ id: "a" }, () => handle("a", [5, 0, 2])),
	requests.run({ id: "b" }, () => handle("b", [0, 4, 1])),
]).then((seen) => ({ seen, sameClass: als.AsyncLocalStorage === AsyncLocalStorage }));
`;

/** The scratch folders the tests write into. */
const SCRATCH: string[] = [];

afterAll(async () => {
	for (let folder of SCRATCH) await rm(folder, { recursive: true, force: true });
});

/** Bundles {@link ENTRY} into a scratch folder, answering the folder. */
async function build(asyncContext: boolean): Promise<string> {
	let folder = await mkdtemp(join(tmpdir(), "sdxc-desktop-server-build-test-"));
	SCRATCH.push(folder);
	await writeFile(join(folder, "app.js"), ENTRY);
	let [command, ...args] = serverBundleStep(join(folder, "app.js"), join(folder, "out"), {
		asyncContext,
	});
	let built = spawnSync(command ?? "bun", args, { encoding: "utf8" });
	expect(built.status, built.stderr).toBe(0);
	return join(folder, "out");
}

describe("server build", () => {
	test("keeps concurrent requests' stores across every await", { timeout: 30_000 }, async () => {
		let out = await build(true);
		let context = createContext({ setTimeout, clearTimeout, queueMicrotask });
		runInContext(await readFile(join(out, ASYNC_CONTEXT_SCRIPT), "utf8"), context);
		runInContext(await readFile(join(out, "server.js"), "utf8"), context);
		let result: unknown = await runInContext("globalThis.result", context);
		let a = ["a", "a", "a", "a", "a", "a", "a", "a", "a", "a", "a"];
		let b = ["b", "b", "b", "b", "b", "b", "b", "b", "b", "b", "b"];
		expect(result).toEqual({ seen: [a, b], sameClass: true });
	});

	test(
		"opting out writes no runtime and leaves awaits as they were",
		{ timeout: 30_000 },
		async () => {
			let out = await build(false);
			let code = await readFile(join(out, "server.js"), "utf8");
			expect(code).not.toContain("__sdxc_ac");
			expect(await stat(join(out, ASYNC_CONTEXT_SCRIPT)).catch(() => null)).toBeNull();
		},
	);
});

describe("workingJsx", () => {
	test("reads JSX settings through extends, nearest first, as production JSX", async () => {
		let folder = await mkdtemp(join(tmpdir(), "sdxc-desktop-jsx-test-"));
		SCRATCH.push(folder);
		await writeFile(
			join(folder, "base.json"),
			'{ "compilerOptions": { "jsx": "react", "jsxFactory": "h", "jsxImportSource": "base" } }',
		);
		await writeFile(
			join(folder, "tsconfig.json"),
			'{\n// app\n"extends": "./base.json", "compilerOptions": { "jsx": "react-jsx", "jsxImportSource": "remix/component", }, }',
		);
		let script = `import { workingJsx } from ${JSON.stringify(join(import.meta.dirname, "server-build.ts"))};
			process.stdout.write(JSON.stringify(await workingJsx(${JSON.stringify(folder)})));`;
		let ran = spawnSync("bun", ["-e", script], { encoding: "utf8" });
		expect(ran.status, ran.stderr).toBe(0);
		expect(JSON.parse(ran.stdout)).toEqual({
			runtime: "automatic",
			development: false,
			importSource: "remix/component",
			factory: "h",
		});
	});
});

describe("serverPage", () => {
	test("loads the runtime before anything else on the page", () => {
		let page = "<html>\n\t<head>\n\t\t<script>x()</script>\n\t</head>\n</html>";
		expect(serverPage(page, true)).toBe(
			`<html>\n\t<head>\n\t\t<script src="${ASYNC_CONTEXT_SCRIPT}"></script>\n\t\t<script>x()</script>\n\t</head>\n</html>`,
		);
		expect(serverPage(page, false)).toBe(page);
	});
});
