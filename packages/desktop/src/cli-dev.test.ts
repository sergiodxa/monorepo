/**
 * Tests for `sdxc-desktop dev`: the app runs as a child the test holds open, a source
 * edit under the working directory rebuilds only the bundles and rewrites the reload
 * stamp, and the command ends when the app quits or the run is aborted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { ExecOutput, ExecRequest } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { CancelledError, ExecError } from "@sdxc/cli";
import { invoke } from "@sdxc/cli/test";
import { failure, success } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { isWatched, RELOAD_STAMP } from "./cli-dev.js";
import { cli } from "./cli.js";

/** The directory each test runs in, holding a server entry. */
const FIXTURE = { dir: "" };

beforeEach(async () => {
	FIXTURE.dir = await mkdtemp(join(tmpdir(), "sdxc-desktop-dev-"));
	await writeFile(join(FIXTURE.dir, "server.ts"), "export {};\n");
});

afterEach(async () => {
	await rm(FIXTURE.dir, { recursive: true, force: true });
});

/** What the fake app answers when it ends. */
type AppOutcome = Result<ExecOutput, ExecError | CancelledError>;

/** The running app as a child the test ends when it chooses. */
class HeldApp {
	/** How the command started the app, once it has. */
	request: ExecRequest | null = null;

	#launched = Promise.withResolvers<void>();
	#ended = Promise.withResolvers<AppOutcome>();

	/** Resolves once the command has started the app. */
	get launched(): Promise<void> {
		return this.#launched.promise;
	}

	/** Records the launch and answers once the test quits the app or the run aborts. */
	start(request: ExecRequest): Promise<AppOutcome> {
		this.request = request;
		request.signal.addEventListener("abort", () => this.quit(failure(new CancelledError())));
		this.#launched.resolve();
		return this.#ended.promise;
	}

	quit(outcome: AppOutcome): void {
		this.#ended.resolve(outcome);
	}
}

/** How long a file change may take to reach the watcher when the whole suite shares the machine. */
const WATCH_TIMEOUT_MS = 15_000;

/** Runs `dev`, answering build tools with success and holding the app open until `app.quit`. */
function run(argv: string[], app: HeldApp, signal?: AbortSignal) {
	let executable = join(FIXTURE.dir, "dist", "Notes.app", "Contents", "MacOS", "Notes");
	return invoke(cli, argv, {
		cwd: FIXTURE.dir,
		interactive: false,
		...(signal === undefined ? {} : { signal }),
		async exec(command: readonly string[], request: ExecRequest) {
			if (command[0] === executable) return app.start(request);
			let stdout = command[0] === "xcrun" ? "/SDKs/MacOSX.sdk\n" : "";
			return success({ code: 0, stdout, stderr: "", output: stdout });
		},
	});
}

/** How many times the server entry was bundled so far. */
function serverBuilds(calls: { command: string[] }[]) {
	return calls.filter(
		(call) =>
			call.command[0] === "bun" && call.command.some((arg) => arg.includes("sdxc-desktop-server-")),
	).length;
}

describe("sdxc-desktop dev", () => {
	test("runs the built app in debug mode and exits 0 when it quits", async () => {
		let app = new HeldApp();
		let running = run(["dev", "server.ts", "--name", "Notes"], app);
		await app.launched;

		expect(app.request?.env.DESKTOP_DEBUG).toBe("1");
		expect(app.request?.stdio).toBe("inherit");
		app.quit(success({ code: 0, stdout: "", stderr: "", output: "" }));
		let { code, exec } = await running;

		expect(code).toBe(0);
		expect(exec.some((call) => call.command[0] === "swiftc")).toBe(true);
	});

	test(
		"rebuilds only the bundles on a source change and rewrites the reload stamp",
		async () => {
			let app = new HeldApp();
			let calls: { command: string[] }[] = [];
			let running = run(["dev", "server.ts", "--name", "Notes"], app).then((result) => {
				calls = result.exec;
				return result;
			});
			await app.launched;
			let stamp = join(FIXTURE.dir, "dist", "Notes.app", "Contents", "Resources", RELOAD_STAMP);
			await writeFile(join(FIXTURE.dir, "server.ts"), "export const changed = true;\n");
			await vi.waitFor(async () => expect(await readFile(stamp, "utf8")).toMatch(/^\d+\n$/), {
				timeout: WATCH_TIMEOUT_MS,
			});
			app.quit(success({ code: 0, stdout: "", stderr: "", output: "" }));
			let { code, stderr } = await running;

			expect(code).toBe(0);
			expect(stderr).toContain("Rebuilt; reloading");
			expect(serverBuilds(calls)).toBe(2);
			expect(calls.filter((call) => call.command[0] === "swiftc")).toHaveLength(1);
		},
		WATCH_TIMEOUT_MS + 5000,
	);

	test("Ctrl-C stops the app and exits 0", async () => {
		let app = new HeldApp();
		let controller = new AbortController();
		let running = run(["dev", "server.ts", "--name", "Notes"], app, controller.signal);
		await app.launched;
		controller.abort();

		let { code } = await running;
		expect(code).toBe(0);
	});

	test("exits 1 when the app crashes", async () => {
		let app = new HeldApp();
		let running = run(["dev", "server.ts", "--name", "Notes"], app);
		await app.launched;
		app.quit(failure(new ExecError("exited 134", { command: [], code: 134 })));

		expect((await running).code).toBe(1);
	});
});

describe("isWatched", () => {
	test("skips the build output, node_modules and dot folders", () => {
		let root = "/project";

		expect(isWatched(root, "app/routes.ts", "/project/dist")).toBe(true);
		expect(isWatched(root, null, "/project/dist")).toBe(true);
		expect(isWatched(root, "dist/Notes.app/Contents/Resources/.reload", "/project/dist")).toBe(
			false,
		);
		expect(isWatched(root, "node_modules/remix/index.js", "/project/dist")).toBe(false);
		expect(isWatched(root, ".git/index", "/project/dist")).toBe(false);
		expect(isWatched(root, "distribution/notes.md", "/project/dist")).toBe(true);
	});
});
