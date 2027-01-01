/**
 * Tests `sdxc-stories` as a person meets it: the check over real apps on disk, run by Bun, and
 * what each command says when Bun is missing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { invoke } from "@sdxc/cli/test";
import { chromium } from "playwright";
import { describe, expect, test } from "vitest";

import { APP_FILES, BROKEN_FILES, writeApp } from "./app.cases.js";
import { cli } from "./cli.js";

/**
 * Playwright's Chromium when that file is installed. CI installs the headless shell, and
 * naming a missing path stops Bun from finding the Chrome already on the machine.
 */
function chromePath(): string | undefined {
	let path = chromium.executablePath();
	return existsSync(path) ? path : undefined;
}

/** Runs the program in `cwd`, as its own process because Bun loads the stories. */
function run(cwd: string, ...args: string[]) {
	let entry = join(import.meta.dirname, "cli.ts");
	let chrome = chromePath();
	let env = chrome === undefined ? { ...process.env } : { ...process.env, BUN_CHROME_PATH: chrome };
	let { status, stdout, stderr } = spawnSync("bun", [entry, ...args], {
		cwd,
		env,
		encoding: "utf8",
	});
	return { code: status, stdout, stderr };
}

describe("check", () => {
	test("passes when every story renders", () => {
		let checked = run(writeApp(APP_FILES), "check");
		expect(checked).toEqual({ code: 0, stdout: "✓ 7 stories in 3 files rendered.\n", stderr: "" });
	});

	test("lists a file that does not load once, and each story that throws", () => {
		let checked = run(writeApp({ ...APP_FILES, ...BROKEN_FILES }), "check", "--json");
		let report = JSON.parse(checked.stdout);
		expect(checked.code).toBe(1);
		expect(report).toMatchObject({ files: 5, stories: 9 });
		expect(report.failures).toEqual([
			{ file: "views/missing.stories.tsx", message: expect.stringContaining("./gone") },
			{ file: "views/throws.stories.tsx", story: "bad", message: "No invoices given" },
		]);
	});

	test("fails a story whose island does not compile for the browser", () => {
		let root = writeApp({
			...APP_FILES,
			"views/broken.tsx": `
				import { clientEntry } from "@remix-run/component";
				export let Broken = clientEntry(import.meta.url, function Broken() {
					return () => <button onClick={async () => { await import("./nowhere"); }}>x</button>;
				});
			`,
			"views/broken.stories.tsx": `
				import { Broken } from "./broken";
				export default { island: () => <Broken /> };
			`,
		});
		let checked = run(root, "check");
		expect(checked.code).toBe(1);
		expect(checked.stdout).toContain("✗ views/broken.stories.tsx, island");
		expect(checked.stdout).toContain("8 stories in 4 files, 1 failure.");
	});

	test("passes an app without stories", () => {
		let checked = run(writeApp({ "tsconfig.json": APP_FILES["tsconfig.json"]! }), "check");
		expect(checked).toMatchObject({ code: 0, stdout: "No stories found.\n" });
	});

	test("exits 2 when the config does not load", () => {
		let checked = run(
			writeApp({ ...APP_FILES, ".config/stories.tsx": `import "./gone";` }),
			"check",
		);
		expect(checked.code).toBe(2);
		expect(checked.stderr).toContain(".config/stories.tsx: ");
	});
});

/** Width and height of a PNG, from its header. */
function pngSize(path: string): [number, number] {
	let header = readFileSync(path);
	return [header.readUInt32BE(16), header.readUInt32BE(20)];
}

describe("screenshot", { timeout: 120_000 }, () => {
	test("writes to a folder outside the app and prints where", () => {
		let root = writeApp(APP_FILES);
		let out = join(writeApp({}), "shots");
		let taken = run(root, "screenshot", "views/counter/zero", "--out", out);
		let path = join(out, "views/counter/zero-1280-light.png");
		expect(taken).toEqual({ code: 0, stdout: `${path}\n`, stderr: "" });
		expect(pngSize(path)).toEqual([1280, 800]);
	});

	test("writes each story it is given, at every width and scheme", () => {
		let root = writeApp(APP_FILES);
		let taken = run(
			root,
			"screenshot",
			"views/counter.tsx",
			"views/page/whole",
			"--out",
			"shots",
			"-w",
			"narrow,900",
			"-s",
			"both",
		);
		expect(taken).toMatchObject({ code: 0, stderr: "" });
		let paths = taken.stdout.trim().split("\n");
		expect(paths).toEqual(
			["counter/zero", "counter/many", "page/whole"].flatMap((story) =>
				["320-light", "320-dark", "900-light", "900-dark"].map(
					(as) => `shots/views/${story}-${as}.png`,
				),
			),
		);
		expect(paths.map((path) => pngSize(join(root, path)))).toEqual(
			[0, 1, 2].flatMap(() => [
				[320, 800],
				[320, 800],
				[900, 800],
				[900, 800],
			]),
		);
		let [light, dark] = ["light", "dark"].map((scheme) =>
			readFileSync(join(root, `shots/views/page/whole-900-${scheme}.png`)),
		);
		expect(light!.equals(dark!)).toBe(true);
	});

	test("takes the whole page after its press, and reports what it logs", () => {
		let root = writeApp({
			...APP_FILES,
			"views/tall.tsx": `
				import { clientEntry, on } from "@remix-run/component";
				export let Tall = clientEntry(import.meta.url, function Tall(handle) {
					let open = false;
					return () => (
						<button data-story-press="" mix={on("click", () => { open = true; console.error("pressed", 1); void handle.update(); })}>
							<span style={{ display: "block", blockSize: open ? "2000px" : "10px" }} />
						</button>
					);
				});
			`,
			"views/tall.stories.tsx": `
				import { Tall } from "./tall";
				export default { open: () => <Tall /> };
			`,
		});
		let taken = run(root, "screenshot", "views/tall", "--json");
		let { screenshots } = JSON.parse(taken.stdout);
		expect(screenshots).toEqual([
			{
				story: "views/tall/open",
				width: 1280,
				scheme: "light",
				path: "node_modules/.cache/sdxc-stories/views/tall/open-1280-light.png",
				console: ["pressed 1"],
			},
		]);
		expect(pngSize(join(root, screenshots[0].path))[1]).toBeGreaterThan(2000);
	});

	test("shows a story as the device, the settings and the direction asked for draw it", () => {
		let rule = (query: string, id: string) => `@media ${query} { #${id} { block-size: 1000px; } }`;
		let root = writeApp({
			...APP_FILES,
			"app.css": [
				rule("(hover: none) and (pointer: coarse)", "touch"),
				rule("(prefers-contrast: more)", "contrast"),
				rule("(prefers-reduced-transparency: reduce)", "transparency"),
				rule("(forced-colors: active)", "colors"),
				rule("print", "print"),
				`#text { block-size: 50rem; } [dir="rtl"] #dir { block-size: 1000px; }`,
			].join("\n"),
			"views/media.stories.tsx": `
				let ids = ["touch", "contrast", "transparency", "colors", "print", "text", "dir"];
				export default { all: () => <>{ids.map((id) => <div key={id} id={id} />)}</> };
			`,
		});
		/** Height of the one picture taken with `flags`, over the 50rem every one has. */
		function height(name: string, ...flags: string[]) {
			let taken = run(root, "screenshot", "views/media", "-w", "400", "-o", ".", ...flags);
			expect(taken.stdout).toBe(`views/media/all-400-light${name}.png\n`);
			return pngSize(join(root, taken.stdout.trim()))[1] - 800;
		}
		let usual = height("");
		expect(usual).toBeLessThan(100);
		expect(height("-text-200", "--text-size", "200")).toBeGreaterThan(700);
		let everything = height(
			"-rtl-touch-more-contrast-reduced-transparency-forced-colors-print",
			"--dir",
			"rtl",
			"--touch",
			"--more-contrast",
			"--reduced-transparency",
			"--forced-colors",
			"--print",
		);
		expect(Math.round((everything - usual) / 1000)).toBe(6);
	});

	test("ends with the window while a modal covers the page", () => {
		let root = writeApp({
			...APP_FILES,
			"app.css": "#tall { block-size: 3000px; }",
			"views/modal.stories.tsx": `
				function Page() {
					return () => (
						<div id="tall" data-story-press="button">
							<button commandfor="ask" command="show-modal">Ask</button>
							<dialog id="ask">Sure?</dialog>
						</div>
					);
				}
				export default { open: () => <Page /> };
			`,
		});
		let taken = run(root, "screenshot", "views/modal", "-w", "400", "-o", ".");
		expect(taken).toMatchObject({ code: 0, stdout: "views/modal/open-400-light.png\n" });
		expect(pngSize(join(root, "views/modal/open-400-light.png"))).toEqual([400, 800]);
	});

	test("keeps a narrow right-to-left page in place, taller than the window or not", () => {
		let root = writeApp({
			...APP_FILES,
			"app.css": `
				body { margin: 0; }
				.stripe { min-inline-size: 150px; background: linear-gradient(to right, red 10px, blue 10px); }
			`,
			"views/stripe.stories.tsx": `
				function Stripe(handle) {
					return () => <div class="stripe" style={"block-size: " + handle.props.height} />;
				}
				export default {
					short: () => <Stripe height="200px" />,
					tall: () => <Stripe height="2000px" />,
				};
			`,
		});
		let taken = run(root, "screenshot", "views/stripe", "-w", "390", "-d", "both", "-o", ".");
		expect(taken).toMatchObject({ code: 0, stderr: "" });
		for (let story of ["short", "tall"]) {
			let [ltr, rtl] = ["ltr", "rtl"].map((dir) =>
				readFileSync(join(root, `views/stripe/${story}-390-light-${dir}.png`)),
			);
			expect(ltr!.equals(rtl!), story).toBe(true);
		}
	});

	test("shows what waits for a scroll to come into view", () => {
		let root = writeApp({
			...APP_FILES,
			"app.css": `
				#block { margin-block-start: 1500px; block-size: 200px; background: red; }
				@keyframes reveal { from { opacity: 0; translate: 0 24px; } }
				.reveal { animation: reveal auto both; animation-timeline: view(); animation-range: entry; }
			`,
			"views/reveal.stories.tsx": `
				export default {
					still: () => <div id="block" />,
					revealed: () => <div id="block" class="reveal" />,
				};
			`,
		});
		let taken = run(root, "screenshot", "views/reveal", "-w", "400", "-o", ".");
		expect(taken).toMatchObject({ code: 0, stderr: "" });
		let [still, revealed] = ["still", "revealed"].map((story) =>
			readFileSync(join(root, `views/reveal/${story}-400-light.png`)),
		);
		expect(revealed!.equals(still!)).toBe(true);
	});

	test("draws a grid over the page and over a modal", () => {
		let root = writeApp({
			...APP_FILES,
			"views/modal.stories.tsx": `
				export default {
					open: () => (
						<div data-story-press="button">
							<button commandfor="ask" command="show-modal">Ask</button>
							<dialog id="ask">Sure?</dialog>
						</div>
					),
				};
			`,
		});
		let stories = ["views/counter/zero", "views/modal/open"];
		let flags = ["-w", "400", "-o", "."];
		let plain = run(root, "screenshot", ...stories, ...flags)
			.stdout.trim()
			.split("\n");
		let lined = run(root, "screenshot", ...stories, ...flags, "--grid", "8");
		expect(lined.stdout).toBe(
			"views/counter/zero-400-light-grid-8.png\nviews/modal/open-400-light-grid-8.png\n",
		);
		for (let [index, path] of lined.stdout.trim().split("\n").entries()) {
			let before = join(root, plain[index]!);
			expect(pngSize(join(root, path))).toEqual(pngSize(before));
			expect(readFileSync(join(root, path)).equals(readFileSync(before))).toBe(false);
		}
		expect(run(root, "screenshot", ...stories, "--grid", "2").code).toBe(2);
	});

	test("draws a denser picture of a shorter window", () => {
		let root = writeApp(APP_FILES);
		let flags = ["-w", "300", "--height", "500", "--scale", "2", "--dir", "both", "-o", "shots"];
		let taken = run(root, "screenshot", "views/counter/zero", ...flags);
		let paths = taken.stdout.trim().split("\n");
		expect(paths).toEqual([
			"shots/views/counter/zero-300-light-ltr-500-tall-2x.png",
			"shots/views/counter/zero-300-light-rtl-500-tall-2x.png",
		]);
		expect(pngSize(join(root, paths[0]!))).toEqual([600, 1000]);
	});

	test("lists a story that fails and still takes the others", () => {
		let root = writeApp({ ...APP_FILES, ...BROKEN_FILES });
		let taken = run(root, "screenshot", "views/throws", "views/missing", "--out", "shots");
		expect(taken.code).toBe(1);
		expect(taken.stdout).toContain("shots/views/throws/fine-1280-light.png\n");
		expect(taken.stdout).toContain("✗ views/throws.stories.tsx, bad\n  Error: No invoices given");
		expect(taken.stdout).toContain("✗ views/missing.stories.tsx\n");
		expect(existsSync(join(root, "shots/views/throws/bad-1280-light.png"))).toBe(false);
	});

	test("exits 2 on a path or a width that names nothing", () => {
		let root = writeApp(APP_FILES);
		let story = run(root, "screenshot", "views/counter/none");
		expect(story).toMatchObject({ code: 2, stdout: "" });
		expect(story.stderr).toContain("views/counter/zero");
		let width = run(root, "screenshot", "--width", "wide");
		expect(width).toMatchObject({ code: 2, stdout: "" });
		expect(width.stderr).toContain(`"wide" is not a width in pixels or one of: narrow`);
	});
});

test("says how to get Bun when it is missing", async () => {
	for (let args of [[], ["check"], ["screenshot"]]) {
		let missing = await invoke(cli, args);
		expect(missing.code).toBe(2);
		expect(missing.stderr).toContain("https://bun.com");
	}
});

test("rejects a port that is not one", async () => {
	expect((await invoke(cli, ["--port", "70000"])).code).toBe(2);
});
