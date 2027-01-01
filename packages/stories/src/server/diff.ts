/**
 * Draws the stories of two versions of an app and keeps the pictures that differ. Both versions are
 * drawn here, by the same browser, fonts and clock, so a difference comes from the code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import { join, relative, resolve } from "node:path";

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { CheckFailure } from "./check.js";
import type { Difference } from "./compare.js";
import type { FingerprintOptions, FingerprintReport } from "./fingerprint.js";
import type { Screenshot, ScreenshotOptions, ScreenshotReport } from "./screenshot.js";

import { checkOutBase } from "./base-version.js";
import { compareFiles } from "./compare.js";
import { writeDiffPage } from "./diff-page.js";
import { isWithin } from "./project.js";

/** Comparisons made at once; each holds two decoded pictures. */
const MAX_COMPARISONS = 4;

/** Share of a picture that has to differ for the change to be believed at once. */
const SMALL_SHARE = 0.01;

/** Up to this many changes are all drawn again, since content that loads late can miss a picture. */
const FEW_CHANGES = 50;

/** How many times a small difference is drawn again; a real one is there every time. */
const MAX_REDRAWS = 3;

/** The stories of a version that does not have the app. */
const NO_STORIES: FingerprintReport = { fingerprints: {}, skipped: [], broken: [], widths: 0 };

/** The pictures of no story. */
const NO_PICTURES: ScreenshotReport = { screenshots: [], failures: [], skipped: [] };

/** What to compare, and how to draw it. */
export interface DiffOptions extends Omit<ScreenshotOptions, "comparison"> {
	/** The branch, tag or commit to compare with. */
	ref: string;
}

/** One picture that is not as it was. */
export interface Change extends Difference {
	/** What is shown: the story, its width, scheme and direction. */
	story: string;
	width: number;
	scheme: Screenshot["scheme"];
	dir?: Screenshot["dir"];
	/** Where each picture is, from the app's root. */
	before: string;
	after: string;
}

/** What `sdxc-stories diff` found. */
export interface DiffReport {
	/** The commit compared with. */
	base: string;
	/** The page that shows every change, from the app's root. */
	page: string;
	changed: Change[];
	/** Ids of stories only the working copy has. */
	added: string[];
	/** Ids of stories only the other version has. */
	removed: string[];
	/** How many pictures are the same in both versions. */
	same: number;
	/** Ids of the stories their files leave out with `skipDiff`. */
	skipped: string[];
	/** Stories that do not render now. */
	failures: CheckFailure[];
	/** Stories that did not render in the other version, so they have nothing to be compared with. */
	baseFailures: CheckFailure[];
	/** Why nothing could be compared. */
	fatal?: string;
}

/**
 * Compares the stories of the app in `root` with those of another version.
 *
 * @param root - Absolute path of the app's folder.
 */
export async function diffStories(root: string, options: DiffOptions): Promise<DiffReport> {
	let { ref, out, ...drawing } = options;
	let folder = resolve(root, out);
	let report: DiffReport = {
		base: "",
		page: relative(root, join(folder, "index.html")),
		changed: [],
		added: [],
		removed: [],
		same: 0,
		skipped: [],
		failures: [],
		baseFailures: [],
	};
	for (let name of ["before", "after", "index.html"]) {
		await rm(join(folder, name), { recursive: true, force: true });
	}

	let checkedOut = await checkOutBase(root, ref);
	if (isFailure(checkedOut)) return { ...report, fatal: checkedOut.error.message };
	await using base = checkedOut.data;
	report.base = base.commit;

	let now = Date.now();
	let { paths, widths } = drawing;
	let { tops } = base;
	let isInBase = existsSync(base.root);
	let [current, old] = await Promise.all([
		fingerprint(root, { paths, widths, now, top: tops.current, allowUnknown: false }),
		isInBase
			? fingerprint(base.root, { paths, widths, now, top: tops.base, allowUnknown: true })
			: success(NO_STORIES),
	]);
	if (isFailure(current)) return { ...report, fatal: current.error.message };
	if (isFailure(old)) return { ...report, fatal: `At ${ref}: ${old.error.message}` };
	let [prints, oldPrints] = [current.data, old.data];

	/** The pictures of some stories in both versions, drawn at once. */
	async function drawBoth(ids: string[]) {
		if (ids.length === 0) return success([NO_PICTURES, NO_PICTURES] as const);
		let comparison = { now, allowUnknown: true };
		let some = { ...drawing, paths: ids, comparison };
		let [present, past] = await Promise.all([
			draw(root, { ...some, out: join(folder, "after") }),
			isInBase ? draw(base.root, { ...some, out: join(folder, "before") }) : success(NO_PICTURES),
		]);
		if (isFailure(present)) return present;
		return isFailure(past) ? past : success([present.data, past.data] as const);
	}

	let unchanged = 0;
	let doubted = [...prints.broken, ...oldPrints.broken];
	for (let [id, print] of Object.entries(prints.fingerprints)) {
		if (print !== "" && print === oldPrints.fingerprints[id]) unchanged += 1;
		else if (print === "" || id in oldPrints.fingerprints) doubted.push(id);
	}
	let drawn = await drawBoth(doubted);
	if (isFailure(drawn)) return { ...report, fatal: drawn.error.message };
	let [after, before] = drawn.data;
	let pairs = pairUp(root, folder, before.screenshots, after.screenshots);
	let compared = await compareAll(root, pairs);
	if (isFailure(compared)) return { ...report, fatal: compared.error.message };
	let changed = compared.data;

	let isFew = changed.length <= FEW_CHANGES;
	for (let round = 0; round < MAX_REDRAWS; round++) {
		let doubtful = new Set(
			changed.filter(round === 0 && isFew ? () => true : isSmall).map((change) => change.story),
		);
		if (doubtful.size === 0) break;
		if (isFailure(await drawBoth([...doubtful]))) break;
		let again = await compareAll(
			root,
			pairs.filter((pair) => doubtful.has(pair.story) && existsSync(pair.beforePath)),
		);
		if (isFailure(again)) return { ...report, fatal: again.error.message };
		let still = new Map(again.data.map((change) => [change.after, change]));
		changed = changed.flatMap((change) => {
			if (!doubtful.has(change.story)) return [change];
			return still.get(change.after) ?? [];
		});
	}

	let has = new Set([...Object.keys(prints.fingerprints), ...prints.skipped]);
	let had = new Set([...Object.keys(oldPrints.fingerprints), ...oldPrints.skipped]);
	let broken = [...after.failures, ...before.failures].map(toStoryId);
	let works = (id: string) => !broken.some((failed) => isWithin(id, failed));
	report = {
		...report,
		changed,
		same: unchanged * prints.widths * schemesAndDirs(drawing) + pairs.length - changed.length,
		added: [...has].filter((id) => !had.has(id) && works(id)),
		removed: [...had].filter((id) => !has.has(id) && works(id)),
		skipped: prints.skipped,
		failures: after.failures,
		baseFailures: before.failures,
	};
	await writeDiffPage(folder, ref, report);
	return report;
}

/** How many pictures each width of a story has. */
function schemesAndDirs({ schemes, dirs }: Pick<DiffOptions, "schemes" | "dirs">): number {
	return schemes.length * Math.max(dirs.length, 1);
}

/** The id of a story that failed, or of its whole file. */
function toStoryId({ file, story }: CheckFailure): string {
	let id = file.replace(/\.stories\.tsx$/, "");
	return story === undefined ? id : `${id}/${story}`;
}

/** Takes the pictures of the version in `root`. */
function draw(root: string, options: ScreenshotOptions): Promise<Result<ScreenshotReport, Error>> {
	return runIn<ScreenshotReport>(root, "screenshot", options);
}

/** Sums up the stories of the version in `root`. */
function fingerprint(
	root: string,
	options: FingerprintOptions,
): Promise<Result<FingerprintReport, Error>> {
	return runIn<FingerprintReport>(root, "fingerprint", options);
}

/** Runs one mode in a process of its own, started in the folder of the version it is for. */
async function runIn<Report extends { fatal?: string }>(
	root: string,
	mode: string,
	options: object,
): Promise<Result<Report, Error>> {
	let child = Bun.spawn([process.execPath, process.argv[1]!, mode, JSON.stringify(options)], {
		cwd: root,
		stdin: "ignore",
		stdout: "pipe",
		stderr: "pipe",
	});
	let [stdout, stderr, code] = await Promise.all([
		new Response(child.stdout).text(),
		new Response(child.stderr).text(),
		child.exited,
	]);
	if (code !== 0) return failure(new Error(stderr.trim() || `\`${mode}\` stopped with ${code}`));
	let report: Report = JSON.parse(stdout);
	return report.fatal === undefined ? success(report) : failure(new Error(report.fatal));
}

/** One picture in both versions. */
interface Pair extends Screenshot {
	/** Absolute path of each picture. */
	beforePath: string;
	afterPath: string;
}

/** Finds each picture's other version: the same story drawn the same way. */
function pairUp(
	root: string,
	folder: string,
	before: readonly Screenshot[],
	after: readonly Screenshot[],
): Pair[] {
	let old = new Set(before.map((shot) => keyOf(shot)));
	return after
		.filter((shot) => old.has(keyOf(shot)))
		.map((shot) => {
			let afterPath = resolve(root, shot.path);
			let beforePath = join(folder, "before", relative(join(folder, "after"), afterPath));
			return { ...shot, beforePath, afterPath };
		});
}

/** Compares each pair, and removes those that are equal, so the folder holds only what changed. */
async function compareAll(root: string, pairs: readonly Pair[]): Promise<Result<Change[], Error>> {
	let found: (Change | undefined)[] = [];
	let error: Error | undefined;
	let next = 0;
	async function work() {
		while (next < pairs.length && error === undefined) {
			let index = next++;
			let { story, width, scheme, dir, beforePath, afterPath } = pairs[index]!;
			let compared = await compareFiles(beforePath, afterPath);
			if (isFailure(compared)) {
				error = compared.error;
			} else if (compared.data === undefined) {
				await Promise.all([rm(beforePath), rm(afterPath)]);
			} else {
				found[index] = {
					...compared.data,
					story,
					width,
					scheme,
					...(dir && { dir }),
					before: relative(root, beforePath),
					after: relative(root, afterPath),
				};
			}
		}
	}
	await Promise.all(Array.from({ length: MAX_COMPARISONS }, work));
	return error ? failure(error) : success(found.filter((change) => change !== undefined));
}

/** Whether so little differs that the browser, drawing the same page again, may be the cause. */
function isSmall({ pixels, size }: Change): boolean {
	return pixels / (size.width * size.height) < SMALL_SHARE;
}

/** What makes two pictures the same view. */
function keyOf({ story, width, scheme, dir }: Screenshot): string {
	return [story, width, scheme, dir ?? ""].join(" ");
}
