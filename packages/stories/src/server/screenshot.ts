/**
 * Takes a picture of each story in a headless Chrome that Bun drives itself, so there is nothing to
 * install beyond the browser. Each story is its own page, loaded and settled before its picture,
 * and several load at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdir } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Conditions } from "../conditions.js";
import type { Direction, Scheme } from "../ui/view.js";

import { READY_MARK } from "../browser/names.js";
import { describeConditions } from "../conditions.js";
import { gridStyle } from "../ui/grid.js";
import { storyHref } from "../ui/view.js";

import type { CheckFailure } from "./check.js";

import { stopClock, stopClockScript } from "./clock.js";
import { listen } from "./listen.js";
import { CONFIG_FILE, Project, toError } from "./project.js";
import { describeUnknown, findStories } from "./select.js";

/** The size browsers set text at when the reader asks for no other. */
const TEXT_PX = 16;

/** The tallest picture Chrome draws in one piece. */
const MAX_HEIGHT = 16_384;

/** How long a page may take to load before its story counts as failed. */
const LOAD_TIMEOUT_MS = 20_000;

/** How long a loaded page may take to hydrate and to load its images. */
const SETTLE_TIMEOUT_MS = 5000;

/** How many times a page's animations are ended, since the end of one may start another. */
const MAX_ROUNDS = 10;

/** Pages open at once; more of them only wait for the processor. */
const MAX_PAGES = 6;

/** Which stories to take pictures of, and how. */
export interface ScreenshotOptions {
	/** Paths of stories, files or folders; none means every story. */
	paths: string[];
	/** Widths in CSS pixels or names of the app's viewports. */
	widths: string[];
	schemes: Scheme[];
	/** Directions to show each story in; none leaves it as its page declares. */
	dirs: Direction[];
	conditions: Conditions;
	/** The folder to write to, from the app's root. */
	out: string;
	/** What a comparison of two versions asks for; absent when the pictures are to be looked at. */
	comparison?: {
		/** The present every story sees, in milliseconds since 1970. */
		now: number;
		/** Takes `paths` that name nothing as no stories, for a version that may not have them yet. */
		allowUnknown: boolean;
	};
}

/** One picture on disk. */
export interface Screenshot {
	/** The story's path under `/stories/`. */
	story: string;
	width: number;
	scheme: Scheme;
	/** Absent when the story runs the way its page declares. */
	dir?: Direction;
	/** Where the picture is, from the app's root. */
	path: string;
	/** Errors and warnings the page wrote to its console. */
	console: string[];
}

/** What `sdxc-stories screenshot` did. */
export interface ScreenshotReport {
	screenshots: Screenshot[];
	/** Stories without a picture because they do not render. */
	failures: CheckFailure[];
	/** Ids of the stories left out of a comparison; empty otherwise. */
	skipped: string[];
	/** Why no picture could be taken. */
	fatal?: string;
}

/** One picture to take. */
interface Shot extends Omit<Screenshot, "console"> {
	file: string;
	name: string;
}

/** What a page answers once it is still. */
interface Settled {
	height: number;
	/** The text of the error page; absent when the story rendered. */
	error?: string;
}

/**
 * Takes the pictures. A story that fails is reported and the rest are still taken.
 *
 * @param root - Absolute path of the app's folder.
 */
export async function takeScreenshots(
	root: string,
	options: ScreenshotOptions,
): Promise<ScreenshotReport> {
	let report: ScreenshotReport = { screenshots: [], failures: [], skipped: [] };
	let { comparison } = options;
	if (comparison) stopClock(comparison.now);
	let project = new Project(root);
	let config = await project.config();
	if (isFailure(config)) return { ...report, fatal: `${CONFIG_FILE}: ${config.error.message}` };
	let widths = readWidths(options.widths, config.data.viewports);
	if (isFailure(widths)) return { ...report, fatal: widths.error.message };
	let selection = await findStories(project, options.paths);
	if (selection.unknown.length > 0 && !comparison?.allowUnknown) {
		return { ...report, fatal: selection.unknown.map(describeUnknown).join("\n") };
	}

	let shots: Shot[] = [];
	let dirs = options.dirs.length > 0 ? options.dirs : [undefined];
	let suffix = describeConditions(options.conditions);
	for (let file of selection.files) {
		if (file.error) report.failures.push({ file: file.path, message: file.error.message });
		for (let story of file.stories) {
			if (comparison && file.skipDiff.includes(story.id)) {
				report.skipped.push(story.id);
				continue;
			}
			for (let width of widths.data) {
				for (let scheme of options.schemes) {
					for (let dir of dirs) {
						let parts = [story.id, width, scheme, ...(dir ? [dir] : []), ...suffix];
						let path = join(options.out, `${parts.join("-")}.png`);
						let shown = { story: story.id, width, scheme, ...(dir && { dir }), path };
						shots.push({ ...shown, file: file.path, name: story.name });
					}
				}
			}
		}
	}
	if (shots.length === 0) return report;

	let server = listen(root, 0, true);
	try {
		let taken = await takeAll(root, server.origin, shots, options);
		if (isFailure(taken)) return { ...report, fatal: taken.error.message };
		return {
			screenshots: taken.data.screenshots,
			failures: [...report.failures, ...taken.data.failures],
			skipped: report.skipped,
		};
	} finally {
		Bun.WebView.closeAll();
		await server.stop();
	}
}

/** The widths in pixels, from names of viewports and numbers. */
export function readWidths(
	widths: readonly string[],
	viewports: Readonly<Record<string, number>>,
): Result<number[], Error> {
	let pixels = new Set<number>();
	for (let width of widths) {
		let value = Object.hasOwn(viewports, width) ? viewports[width]! : Number(width);
		if (!Number.isInteger(value) || value < 1 || value > MAX_HEIGHT) {
			let names = Object.keys(viewports).join(", ");
			return failure(new Error(`"${width}" is not a width in pixels or one of: ${names}`));
		}
		pixels.add(value);
	}
	return success([...pixels]);
}

/** Shares the shots among a few pages, and keeps the results in the order of the shots. */
async function takeAll(
	root: string,
	origin: string,
	shots: readonly Shot[],
	{ conditions, comparison }: ScreenshotOptions,
): Promise<Result<Pick<ScreenshotReport, "screenshots" | "failures">, Error>> {
	let now = comparison?.now;
	let first = await StoryPage.open(origin, conditions, now);
	if (isFailure(first)) return first;

	let results: Result<Screenshot, Error>[] = [];
	let next = 0;
	async function work(page: StoryPage) {
		while (next < shots.length) {
			let index = next++;
			results[index] = await page.shoot(root, shots[index]!);
		}
	}
	let pages = Math.min(MAX_PAGES, Math.ceil(availableParallelism() / 2), shots.length);
	await Promise.all([
		work(first.data),
		...Array.from({ length: pages - 1 }, async () => {
			let page = await StoryPage.open(origin, conditions, now);
			if (!isFailure(page)) await work(page.data);
		}),
	]);

	let screenshots: Screenshot[] = [];
	let failures = new Map<string, CheckFailure>();
	for (let [index, result] of results.entries()) {
		let { file, name, story } = shots[index]!;
		if (!isFailure(result)) screenshots.push(result.data);
		else failures.set(story, { file, story: name, message: result.error.message });
	}
	return success({ screenshots, failures: [...failures.values()] });
}

/** A browser tab that shows one story after another. */
class StoryPage {
	#origin: string;
	#conditions: Conditions;
	#now: number | undefined;
	#view: Bun.WebView;
	#console: string[] = [];

	private constructor(origin: string, conditions: Conditions, now: number | undefined) {
		this.#origin = origin;
		this.#now = now;
		this.#conditions = conditions;
		this.#view = this.#createView();
	}

	/** Opens a tab, starting the browser with the first one, or answers why there is none. */
	static async open(
		origin: string,
		conditions: Conditions,
		now: number | undefined,
	): Promise<Result<StoryPage, Error>> {
		if (Bun.WebView === undefined) {
			return failure(new Error("Screenshots need a newer Bun. Run `bun upgrade`, then try again."));
		}
		try {
			let page = new StoryPage(origin, conditions, now);
			await page.#prepare();
			return success(page);
		} catch (thrown) {
			let { message } = toError(thrown);
			return failure(
				new Error(
					`Screenshots need Chrome, Chromium or Edge. Install one, or name it in BUN_CHROME_PATH.\n${message}`,
				),
			);
		}
	}

	/** Shows a story and writes its picture. A page that hangs is replaced for the next story. */
	async shoot(root: string, shot: Shot): Promise<Result<Screenshot, Error>> {
		let { story, width, scheme, dir, path } = shot;
		try {
			await this.#emulate(width, scheme);
			this.#console = [];
			let href = this.#origin + storyHref(story, dir);
			await within(LOAD_TIMEOUT_MS, this.#view.navigate(href));
			let { height, error } = await within(LOAD_TIMEOUT_MS, this.#view.evaluate<Settled>(SETTLE));
			if (error !== undefined) return failure(new Error(error));

			if (this.#now !== undefined) await this.#view.evaluate(HOLD_STILL);

			let { grid } = this.#conditions;
			if (grid !== undefined) await this.#view.evaluate(drawGrid(grid, height));

			let target = resolve(root, path);
			await mkdir(dirname(target), { recursive: true });
			await Bun.write(target, await this.#capture(width, height));
			let console = [...new Set(this.#console)];
			return success({
				story,
				width,
				scheme,
				...(dir && { dir }),
				path: isAbsolute(path) ? path : relative(root, target),
				console,
			});
		} catch (thrown) {
			this.#view.close();
			this.#view = this.#createView();
			await this.#prepare();
			return failure(toError(thrown));
		}
	}

	/** A tab of a browser of its own, apart from any the person has open. */
	#createView(): Bun.WebView {
		return new Bun.WebView({
			backend: { type: "chrome", url: false, argv: ["--mute-audio", "--hide-scrollbars"] },
			console: (type, ...values) => {
				if (type === "error" || type === "warning" || type === "warn") {
					this.#console.push(values.map(describeValue).join(" "));
				}
			},
		});
	}

	/** Chrome takes commands for a tab once it has loaded something. */
	async #prepare(): Promise<void> {
		await this.#view.navigate("about:blank");
		this.#view.addEventListener("Runtime.exceptionThrown", (event) => {
			let { exception, text } = (event as MessageEvent).data.exceptionDetails as ExceptionDetails;
			this.#console.push(exception?.description ?? text);
		});
		await this.#view.cdp("Runtime.enable");
		if (this.#now !== undefined) {
			await this.#view.cdp("Page.enable");
			await this.#view.cdp("Page.addScriptToEvaluateOnNewDocument", {
				source: stopClockScript(this.#now),
			});
		}
		let { textSize, touch } = this.#conditions;
		await this.#view.cdp("Page.setFontSizes", {
			fontSizes: { standard: Math.round((TEXT_PX * textSize) / 100) },
		});
		await this.#view.cdp("Emulation.setTouchEmulationEnabled", { enabled: touch });
	}

	/** Motion is reduced so a view is drawn as it comes to rest. */
	async #emulate(width: number, scheme: Scheme): Promise<void> {
		let { height, scale, touch, print, ...prefers } = this.#conditions;
		await this.#view.cdp("Emulation.setDeviceMetricsOverride", {
			width,
			height,
			deviceScaleFactor: scale,
			mobile: touch,
		});
		await this.#view.cdp("Emulation.setEmulatedMedia", {
			media: print ? "print" : "",
			features: [
				{ name: "prefers-color-scheme", value: scheme },
				{ name: "prefers-reduced-motion", value: "reduce" },
				{ name: "prefers-contrast", value: prefers.moreContrast ? "more" : "" },
				{
					name: "prefers-reduced-transparency",
					value: prefers.reducedTransparency ? "reduce" : "",
				},
				{ name: "forced-colors", value: prefers.forcedColors ? "active" : "" },
			],
		});
	}

	/**
	 * The page from its top, past the bottom of the window when `height` is taller. A page that fits
	 * is captured as it stands: reaching beyond the window lays it out again, which shifts a narrow
	 * right-to-left page sideways.
	 */
	async #capture(width: number, height: number): Promise<Buffer> {
		let { data } = await this.#view.cdp<{ data: string }>("Page.captureScreenshot", {
			format: "png",
			captureBeyondViewport: height > this.#conditions.height,
			clip: { x: 0, y: 0, width, height: Math.min(height, MAX_HEIGHT), scale: 1 },
		});
		return Buffer.from(data, "base64");
	}
}

/**
 * Lays the grid over the page from its top. A popover opens over everything, a modal included,
 * and its inline styles win over the app's and the browser's own for popovers.
 */
function drawGrid(size: number, height: number): string {
	let base = { position: "absolute", inset: "0 0 auto 0", inlineSize: "auto", border: "0" };
	let reset = { margin: "0", padding: "0", maxInlineSize: "none", maxBlockSize: "none" };
	let quiet = { pointerEvents: "none", forcedColorAdjust: "none", printColorAdjust: "exact" };
	let shown = { ...base, ...reset, ...quiet, blockSize: `${height}px`, backgroundColor: "#0000" };
	return `(() => {
		let isRTL = getComputedStyle(document.documentElement).direction === "rtl";
		let grid = document.createElement("div");
		grid.popover = "manual";
		Object.assign(grid.style, ${JSON.stringify(shown)});
		Object.assign(grid.style, isRTL ? ${JSON.stringify(gridStyle(size, "rtl"))} : ${JSON.stringify(gridStyle(size))});
		document.documentElement.append(grid);
		grid.showPopover();
	})()`;
}

/** The parts of Chrome's report of an uncaught error that are printed. */
interface ExceptionDetails {
	text: string;
	exception?: { description?: string };
}

/** A console argument as text; Chrome describes an object in its `description`. */
function describeValue(value: unknown): string {
	if (typeof value === "object" && value !== null && "description" in value) {
		return String(value.description);
	}
	return String(value);
}

/** Settles as `promise` does, or rejects when it takes longer than `ms`. */
async function within<T>(ms: number, promise: Promise<T>): Promise<T> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let late = new Promise<never>((_resolve, reject) => {
		timer = setTimeout(() => reject(new Error(`The story took over ${ms / 1000} s to load`)), ms);
	});
	try {
		return await Promise.race([promise, late]);
	} finally {
		clearTimeout(timer);
	}
}

/**
 * Stops what moves forever, such as a spinner, a video or a text cursor, at its start, so two
 * pictures of one story catch it at the same point.
 */
const HOLD_STILL = `(async () => {
	document.documentElement.style.setProperty("caret-color", "transparent", "important");
	for (let animation of document.getAnimations()) {
		if (animation.playState !== "running" || animation.timeline !== document.timeline) continue;
		animation.pause();
		animation.currentTime = 0;
	}
	await Promise.all([...document.querySelectorAll("video")].map(async (video) => {
		video.pause();
		if (video.currentTime === 0) return;
		let sought = new Promise((resolve) => video.addEventListener("seeked", resolve, { once: true }));
		video.currentTime = 0;
		await Promise.race([sought, new Promise((resolve) => setTimeout(resolve, 1000))]);
	}));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
})()`;

/**
 * Runs in the story's page: waits for its islands and marked presses, its images (the ones below
 * the window too) and its fonts, then takes every animation that ends to its end and drops those
 * that follow an element into view, as nobody scrolls. A modal or a popover over the whole window
 * hides the rest of the page, so the picture ends with the window.
 */
const SETTLE = `(async () => {
	let [navigation] = performance.getEntriesByType("navigation");
	if (navigation.responseStatus >= 400) {
		return { height: 0, error: (document.querySelector("pre") ?? document.body).textContent };
	}
	let deadline = performance.now() + ${SETTLE_TIMEOUT_MS};
	let sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
	while (performance.getEntriesByName("${READY_MARK}").length === 0) {
		if (performance.now() > deadline) {
			console.warn("The story's islands were not ready after ${SETTLE_TIMEOUT_MS / 1000} s");
			break;
		}
		await sleep(10);
	}
	let images = [...document.images].map((image) => {
		image.loading = "eager";
		return image.decode().catch(() => {});
	});
	await Promise.race([Promise.all([...images, document.fonts.ready]), sleep(${SETTLE_TIMEOUT_MS})]);
	for (let round = 0; round < ${MAX_ROUNDS}; round++) {
		let isStill = true;
		for (let animation of document.getAnimations()) {
			let isEnding = Number.isFinite(animation.effect?.getComputedTiming().endTime);
			if (isEnding && animation.timeline === document.timeline) {
				isStill &&= animation.playState === "finished";
				animation.finish();
			}
			if (animation.timeline instanceof ViewTimeline) animation.cancel();
		}
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		if (isStill) break;
	}
	let isCovered = [...document.querySelectorAll(":modal, :popover-open")].some((element) => {
		let { width, height } = element.getBoundingClientRect();
		return element.matches(":modal") || (width >= innerWidth && height >= innerHeight);
	});
	if (isCovered) return { height: innerHeight };
	return { height: Math.max(document.documentElement.scrollHeight, innerHeight) };
})()`;
