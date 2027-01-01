/**
 * Tests the `sdxc-pixel-art` command line through `invoke()`: what each kind of drawing looks like
 * in the picture written, the JSON an image becomes, and the message and exit code of each failure.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import type { Exec } from "@sdxc/cli";

import { invoke } from "@sdxc/cli/test";
import { decodeAnimation } from "@sdxc/gif/decode-animation";
import { decode } from "@sdxc/png/decode";
import { encode } from "@sdxc/png/encode";
import { failure, success, unwrap } from "@sdxc/result";
import { beforeAll, describe, expect, test, vi } from "vitest";

import { Bitmap } from "./bitmap.js";
import { isSource } from "./cli-watch.js";
import { cli } from "./cli.js";
import { Font } from "./font.js";
import { Sprite } from "./sprite.js";

const PALETTES = { default: { body: "#86b43c", eye: "#1c3a18" }, red: { body: "#e8603c" } };
const SLIME = Bitmap.parse([".bb.", "bebe"], { palettes: PALETTES, keys: { b: "body", e: "eye" } });
const BLINK = SLIME.clone().rect(0, 1, 4, 1, "body");
const SPRITE = new Sprite({
	frames: { open: SLIME, shut: BLINK },
	animations: {
		blink: { frames: ["open", "shut", "open"], duration: 120 },
		sleep: { frames: ["shut"], duration: 500, loop: false },
	},
});

/** The files every test reads. Each run writes under a name of its own. */
let cwd = "";

/** A module of plain JavaScript that exports what `code` says, with this package at hand. */
function moduleOf(name: string, code: string): void {
	let from = (file: string) => JSON.stringify(pathToFileURL(join(import.meta.dirname, file)).href);
	let imports = ["Bitmap", "Font", "Sheet", "Sprite", "Autotile"]
		.map((part) => `import { ${part} } from ${from(`${part.toLowerCase()}.ts`)};`)
		.join("\n");
	writeFileSync(
		join(cwd, name),
		`${imports}
let slime = Bitmap.fromJSON(${JSON.stringify(SLIME)}).data;
let ink = { palettes: { default: { ink: "#1c1830" }, sky: { ink: "#3c5cc0" } }, keys: { "#": "ink" } };
let font = new Font({
	H: Bitmap.parse(["#.#", "###", "#.#"], ink),
	I: Bitmap.parse(["#", "#", "#"], ink),
});
${code}`,
	);
}

beforeAll(() => {
	cwd = mkdtempSync(join(tmpdir(), "sdxc-pixel-art-"));
	writeFileSync(join(cwd, "slime.json"), JSON.stringify(SLIME));
	writeFileSync(join(cwd, "sprite.json"), JSON.stringify(SPRITE));
	writeFileSync(join(cwd, "all.json"), JSON.stringify({ slime: SLIME, sprite: SPRITE }));
	writeFileSync(join(cwd, "broken.json"), JSON.stringify({ ...SLIME.toJSON(), width: 9 }));
	writeFileSync(join(cwd, "text.json"), "nope");
	moduleOf("slime.ts", "let typed: Bitmap = slime;\nexport default typed;");
	moduleOf("sheet.js", "export default new Sheet({ slime, font });");
	moduleOf("font.js", "export const LIMIT = 3;\nexport const FONT = font;");
	moduleOf("two.js", "export { slime, font };");
	moduleOf("maker.js", "export const SIZE = 4;\nexport async function draw() { return slime; }");
	moduleOf("number.js", "export default 3;");
	moduleOf("throws.js", "new Font({});");
	moduleOf("alias.js", 'import "~/app/art/palette";');
});

/** Runs a command in the folder of the files. */
function run(argv: string[], options: Parameters<typeof invoke>[2] = {}) {
	return invoke(cli, argv, { cwd, ...options });
}

/** The picture of a PNG a run wrote. */
async function picture(name: string) {
	let { data, height, width } = unwrap(await decode(readFileSync(join(cwd, name))).image());
	return { width, height, data: Array.from(data) };
}

/** What `picture` answers for the pixels a drawing has. */
function pixels({ data, height, width }: Bitmap.Pixels) {
	return { width, height, data: Array.from(data) };
}

describe("render", () => {
	test("draws the JSON of a bitmap", async () => {
		let result = await run(["render", "slime.json", "-o", "bitmap.png"]);
		expect(result).toMatchObject({ code: 0, stdout: "", stderr: "Wrote bitmap.png: 4×2\n" });
		expect(await picture("bitmap.png")).toEqual(pixels(SLIME.toImage()));
	});

	test("reads JSON from stdin, scales it and wears a palette", async () => {
		let argv = ["render", "-o", "red.png", "--scale", "3", "--palette", "red"];
		let result = await run(argv, { stdin: JSON.stringify(SLIME) });
		expect(result.code).toBe(0);
		expect(await picture("red.png")).toEqual(pixels(SLIME.recolor("red").scale(3).toImage()));
	});

	test("draws the first frame of a sprite, or the one asked for", async () => {
		await run(["render", "sprite.json", "-o", "first.png"]);
		await run(["render", "sprite.json", "-o", "shut.png", "--frame", "shut"]);
		expect(await picture("first.png")).toEqual(pixels(SLIME.toImage()));
		expect(await picture("shut.png")).toEqual(pixels(BLINK.toImage()));
	});

	test("writes an animation as a GIF with its times", async () => {
		let argv = ["render", "sprite.json", "-o", "blink.gif", "--animation", "blink", "--scale", "2"];
		let result = await run(argv);
		expect(result.stderr).toBe("Wrote blink.gif: 8×4, 3 frames\n");
		let gif = unwrap(await decodeAnimation(readFileSync(join(cwd, "blink.gif"))));
		expect(gif).toMatchObject({ width: 8, height: 4, plays: Infinity });
		expect(gif.frames.map(({ duration }) => duration)).toEqual([120, 120, 120]);
		expect(Array.from(gif.frames[1]!.image.data)).toEqual(
			Array.from(BLINK.scale(2).toImage().data),
		);
		await run(["render", "sprite.json", "-o", "sleep.gif", "--animation", "sleep"]);
		expect(unwrap(await decodeAnimation(readFileSync(join(cwd, "sleep.gif")))).plays).toBe(1);
	});

	test("takes one drawing of a collection", async () => {
		await run(["render", "all.json", "-o", "one.png", "--export", "slime"]);
		expect(await picture("one.png")).toEqual(pixels(SLIME.toImage()));
	});

	test("draws the default export of a TypeScript module", async () => {
		let result = await run(["render", "slime.ts", "-o", "module.png"]);
		expect(result.stderr).toBe("Wrote module.png: 4×2\n");
		expect(await picture("module.png")).toEqual(pixels(SLIME.toImage()));
	});

	test("draws what an exported function makes", async () => {
		await run(["render", "maker.js", "-o", "made.png"]);
		expect(await picture("made.png")).toEqual(pixels(SLIME.toImage()));
	});

	test("draws a sheet", async () => {
		let result = await run(["render", "sheet.js", "-o", "sheet.png"]);
		expect(result.code).toBe(0);
		let shown = await picture("sheet.png");
		expect(shown.data.filter((_, at) => at % 4 === 3 && shown.data[at] === 255)).toHaveLength(16);
	});

	test("writes a text with the only font of a module", async () => {
		let font = fontOf();
		await run(["render", "font.js", "-o", "text.png", "--text", "HI HI", "--max-width", "6"]);
		expect(await picture("text.png")).toEqual(
			pixels(font.write("HI HI", { maxWidth: 6 }).toImage()),
		);
		await run(["render", "font.js", "-o", "letters.png", "--palette", "sky"]);
		expect(await picture("letters.png")).toEqual(
			pixels(font.write("H I").recolor({ ink: "#3c5cc0" }).toImage()),
		);
	});

	test.each([
		[["slime.json", "-o", "a.jpg"], "--output must end in .png or .gif"],
		[["slime.json", "-o", "a.gif"], "A GIF is for a sprite, and this is a bitmap"],
		[["slime.json", "-o", "a.png", "--text", "Hi"], "--text is for a font, and this is a bitmap"],
		[["slime.json", "-o", "a.png", "--palette", "blue"], "blue"],
		[["slime.json", "-o", "a.png", "--scale", "0"], "--scale"],
		[["slime.json", "-o", "a.png", "--scale", "90000"], "too large"],
		[["slime.json", "-o", "missing/a.png"], "Cannot write missing/a.png"],
		[["sheet.js", "-o", "a.png", "--palette", "red"], "a sheet has many"],
		[["sprite.json", "-o", "a.gif"], "it has blink, sleep"],
		[["sprite.json", "-o", "a.gif", "--animation", "run"], "no animation run; it has blink, sleep"],
		[["sprite.json", "-o", "a.png", "--animation", "blink"], "--animation is for a GIF"],
		[["sprite.json", "-o", "a.png", "--frame", "left"], "no frame named left"],
		[["font.js", "-o", "a.png", "--text", "HO"], 'The font has no letter "O"'],
		[["all.json", "-o", "a.png"], "it has slime, sprite; choose one with --export"],
		[["two.js", "-o", "a.png"], "choose one with --export"],
		[["two.js", "-o", "a.png", "--export", "bat"], "there is no bat; it has"],
		[["number.js", "-o", "a.png"], "the default export is not a Bitmap"],
		[["throws.js", "-o", "a.png"], "throws.js: "],
		[["alias.js", "-o", "a.png"], "alias.js: "],
		[["broken.json", "-o", "a.png"], "broken.json: pixels"],
		[["text.json", "-o", "a.png"], "text.json: it is not JSON"],
		[["none.json", "-o", "a.png"], "Cannot read none.json"],
		[["-", "-o", "a.png", "--watch"], "--watch needs a file"],
		[["slime.json", "--watch"], "--watch needs a file"],
	])("exits 2 on %j", async (argv, message) => {
		let result = await run(["render", ...argv]);
		expect(result.code).toBe(2);
		expect(result.stderr).toContain(message);
	});
});

/** The font the modules have. */
function fontOf() {
	let options = { palettes: { default: { ink: "#1c1830" } }, keys: { "#": "ink" } } as const;
	return new Font({
		H: Bitmap.parse(["#.#", "###", "#.#"], options),
		I: Bitmap.parse(["#", "#", "#"], options),
	});
}

describe("watch", () => {
	test("draws again after a change, even when a run fails, until it is stopped", async () => {
		let folder = join(cwd, "watched");
		mkdirSync(folder);
		writeFileSync(join(folder, "art.json"), "{}");
		let commands: (readonly string[])[] = [];
		let exec: Exec = async (command) => {
			commands.push(command);
			if (commands.length > 1) return success({ code: 0, stdout: "", stderr: "", output: "" });
			let { ExecError } = await import("@sdxc/cli");
			return failure(new ExecError("failed", { command, code: 2 }));
		};
		let stop = new AbortController();
		let running = invoke(cli, ["render", "art.json", "-o", "art.png", "--watch"], {
			cwd: folder,
			exec,
			signal: stop.signal,
		});
		await vi.waitFor(() => expect(commands).toHaveLength(1));
		expect(commands[0]?.slice(-4)).toEqual(["render", "art.json", "-o", "art.png"]);
		await vi.waitFor(
			() => {
				writeFileSync(join(folder, "palette.ts"), "export {}");
				expect(commands.length).toBeGreaterThan(1);
			},
			{ timeout: 10_000, interval: 200 },
		);
		stop.abort();
		await running;
	}, 15_000);

	test("looks at code and JSON, and not at pictures, packages or hidden folders", () => {
		expect(["art/slime.ts", "slime.json", "a/b.mjs"].every(isSource)).toBe(true);
		let others = ["slime.png", "node_modules/a/index.js", ".git/a.json", "a/.cache/b.ts"];
		expect(others.some(isSource)).toBe(false);
	});
});

describe("import", () => {
	beforeAll(async () => {
		let large = SLIME.scale(8).toImage();
		writeFileSync(join(cwd, "slime.png"), unwrap(await encode(SLIME.toImage()).bytes()));
		writeFileSync(join(cwd, "large.png"), unwrap(await encode(large).bytes()));
	});

	test("keeps every pixel, so render draws the same image", async () => {
		let result = await run(["import", "slime.png", "-o", "kept.json"]);
		expect(result).toMatchObject({ code: 0, stderr: "Wrote kept.json: 4×2, 2 colors\n" });
		let text = readFileSync(join(cwd, "kept.json"), "utf8");
		let bitmap = unwrap(Bitmap.fromJSON(JSON.parse(text)));
		expect(pixels(bitmap.toImage())).toEqual(pixels(SLIME.toImage()));
	});

	test("makes the image small with the colors asked for", async () => {
		let argv = ["import", "large.png", "-o", "small.json", "--width", "4", "--colors", "2"];
		let result = await run(argv);
		expect(result.code).toBe(0);
		let stored = JSON.parse(readFileSync(join(cwd, "small.json"), "utf8")) as Bitmap.JSON;
		expect([stored.width, stored.height]).toEqual([4, 2]);
		expect(stored.colors.length).toBeLessThanOrEqual(2);
	});

	test.each([
		[["slime.json", "-o", "a.json"], "slime.json: "],
		[["none.png", "-o", "a.json"], "Cannot read none.png"],
		[["slime.png", "--colors", "300"], "--colors"],
	])("exits 2 on %j", async (argv, message) => {
		let result = await run(["import", ...argv]);
		expect(result.code).toBe(2);
		expect(result.stderr).toContain(message);
	});
});
