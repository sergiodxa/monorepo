/**
 * Compares confetti libraries where they run: a real Chromium page with its CPU slowed. Each is
 * bundled as an app would ship it, for its size, then throws the same number of pieces while
 * the work of every frame is timed. `--write` puts the table in the README, and
 * `--only <text>` runs the libraries whose name has it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Browser, CDPSession } from "playwright";

import { chromium } from "playwright";

/** Pieces thrown at once in each timed row. */
const COUNTS = [160, 1000];

/** How many times slower than this machine the page's CPU runs, to stand for a cheap phone. */
const SLOWDOWN = 6;

/** Timed runs of each row, whose median is reported. */
const RUNS = 7;

/** How long one run flies, in milliseconds, before any library lets its pieces go. */
const FLIGHT_MS = 900;

/** Where the README keeps the table. */
const TABLE = /(<!-- browser-bench:start -->\n)[^]*?(<!-- browser-bench:end -->)/;

/** A library as an app would call it. */
interface Entry {
	name: string;
	/** A module that leaves a `fire(count)` function on the page. */
	source: string;
	/** Packages left out of the size, for what an app has already. */
	external?: string[];
	/** Whether to time it; a size-only entry repeats another's code. */
	timed?: boolean;
}

/** The module that draws `react-confetti` with every piece out at once, as the others throw. */
const REACT_SOURCE = `
	import Confetti from "react-confetti";
	import { createElement } from "react";
	import { createRoot } from "react-dom/client";
	window.fire = (numberOfPieces) => {
		let root = document.body.appendChild(document.createElement("div"));
		let size = { width: innerWidth, height: innerHeight };
		let once = { recycle: false, tweenDuration: 1 };
		createRoot(root).render(createElement(Confetti, { ...size, ...once, numberOfPieces }));
	};
`;

const ENTRIES: Entry[] = [
	{
		name: "@sdxc/confetti",
		source: `import { confetti } from "../src/index.ts"; window.fire = (count) => confetti({ count });`,
	},
	{
		name: "canvas-confetti",
		source: `
			import { create } from "canvas-confetti";
			let confetti = create(undefined, { resize: true, useWorker: false });
			window.fire = (particleCount) => confetti({ particleCount });
		`,
	},
	{
		name: "canvas-confetti in its worker",
		source: `
			import confetti from "canvas-confetti";
			window.fire = (particleCount) => confetti({ particleCount });
		`,
	},
	{ name: "react-confetti", source: REACT_SOURCE, external: ["react", "react-dom"] },
	{ name: "react-confetti with React", source: REACT_SOURCE, timed: false },
];

/** Bundles an entry for a browser, minified, as one script. */
async function bundle(entry: Entry, external: string[] = []): Promise<string> {
	let path = `${import.meta.dir}/entry.js`;
	let built = await Bun.build({
		entrypoints: [path],
		files: { [path]: entry.source },
		target: "browser",
		format: external.length > 0 ? "esm" : "iife",
		minify: true,
		external: external.flatMap((name) => [name, `${name}/*`]),
		define: { "process.env.NODE_ENV": '"production"' },
	});
	return built.outputs[0]!.text();
}

/** What a frame cost the page's main thread, in milliseconds. */
interface Cost {
	/** The library's own script. */
	script: number;
	/** Everything, painting included. */
	total: number;
}

/** What a page's main thread has worked since it opened, in milliseconds. */
async function worked(session: CDPSession): Promise<number> {
	let { metrics } = await session.send("Performance.getMetrics");
	return metrics.find(({ name }) => name === "TaskDuration")!.value * 1000;
}

/** The mean cost of a frame over one flight of `count` pieces. */
async function time(browser: Browser, script: string, count: number): Promise<Cost> {
	let page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
	await page.setContent("<!doctype html><title>Confetti</title>");
	let session = await page.context().newCDPSession(page);
	await session.send("Emulation.setCPUThrottlingRate", { rate: SLOWDOWN });
	await session.send("Performance.enable");
	await page.addScriptTag({ content: script });
	let before = await worked(session);
	let [spent, frames] = await page.evaluate(
		async ({ count, flight }) => {
			let request = window.requestAnimationFrame.bind(window);
			let spent = 0;
			let frames = 0;
			let tick = () => {
				frames++;
				request(tick);
			};
			request(tick);
			window.requestAnimationFrame = (callback) =>
				request((now) => {
					let start = performance.now();
					callback(now);
					spent += performance.now() - start;
				});
			(window as unknown as { fire: (count: number) => void }).fire(count);
			await new Promise((resolve) => setTimeout(resolve, flight));
			return [spent, frames] as const;
		},
		{ count, flight: FLIGHT_MS },
	);
	let total = (await worked(session)) - before;
	await page.close();
	return { script: spent / frames, total: total / frames };
}

/** The middle of `values`. */
function median(values: number[]): number {
	return [...values].sort((one, other) => one - other)[Math.floor(values.length / 2)]!;
}

let only = process.argv[process.argv.indexOf("--only") + 1 || process.argv.length] ?? "";
let entries = ENTRIES.filter(({ name }) => name.includes(only));
let scripts = await Promise.all(entries.map((entry) => bundle(entry)));
let costs = new Map<string, Cost[]>();
/** The regular Chromium draws on the GPU where there is one, as a visitor's does. */
let browser = await chromium.launch({ channel: "chromium", args: ["--enable-gpu"] });
for (let run = 0; run < RUNS; run++) {
	for (let count of COUNTS) {
		for (let [at, entry] of entries.entries()) {
			if (entry.timed === false) continue;
			let key = `${entry.name} ${count}`;
			costs.set(key, [...(costs.get(key) ?? []), await time(browser, scripts[at]!, count)]);
		}
	}
}
await browser.close();

/** One timed cell: the script's time, and the whole main thread's. */
function cell(name: string, count: number): string {
	let runs = costs.get(`${name} ${count}`);
	if (runs === undefined) return "";
	let script = median(runs.map((cost) => cost.script));
	return `${script.toFixed(2)} ms (${median(runs.map((cost) => cost.total)).toFixed(2)} ms)`;
}

let rows = await Promise.all(
	entries.map(async (entry) => {
		let size = Bun.gzipSync(await bundle(entry, entry.external)).length;
		let cells = COUNTS.map((count) => cell(entry.name, count));
		return [entry.name, `${(size / 1000).toFixed(1)} KB`, ...cells];
	}),
);
let header = ["Library", "Minified and gzipped", ...COUNTS.map((count) => `${count} pieces`)];
let table = [header, header.map(() => "---"), ...rows]
	.map((row) => `| ${row.join(" | ")} |`)
	.join("\n");
process.stdout.write(`${table}\n`);

if (process.argv.includes("--write")) {
	let readme = Bun.file(`${import.meta.dir}/../README.md`);
	let text = await readme.text();
	await Bun.write(
		readme,
		text.replace(TABLE, (_, start, end) => `${start}\n${table}\n\n${end}`),
	);
}
