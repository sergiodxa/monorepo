/**
 * Sums up everything that decides how a story looks: its HTML and every file its page can load. Two
 * versions with one fingerprint draw one picture, so a comparison opens a browser only for the rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { FRAME_PATH } from "../browser/names.js";
import { storyHref } from "../ui/view.js";

import { stopClock } from "./clock.js";
import { CONFIG_FILE, Project } from "./project.js";
import { readWidths } from "./screenshot.js";
import { describeUnknown, findStories } from "./select.js";
import { StoriesServer } from "./server.js";

/** An address this server answers, as the pages and the compiled scripts write it. */
const ADDRESS = /\/assets\/files\/[^\s"'`<>\\)]+/g;

/**
 * Where Remix writes a random id: the comment an island or a frame starts with, and the start of
 * every `handle.id` of the page.
 */
const RANDOM_ID = /(?<=<!-- rmx:[hf]:)[hf][\da-f]{8}(?= -->)|(?<![\da-z])s[\da-f]{8}(?=-\d)/g;

/** The map back to the source, which says nothing of how a page looks. */
const SOURCE_MAP = /\/\/# sourceMappingURL=\S+/g;

/** Which stories to sum up. */
export interface FingerprintOptions {
	paths: string[];
	/** The widths asked for, checked here so a wrong one is told of before anything is drawn. */
	widths: string[];
	/** The folder that differs between the versions, whose path is left out of what is compared. */
	top: string;
	/** The present every story sees, in milliseconds since 1970. */
	now: number;
	/** Takes `paths` that name nothing as no stories. */
	allowUnknown: boolean;
}

/** What the stories of one version are. */
export interface FingerprintReport {
	/** By story; empty for one that has to be drawn to be compared. */
	fingerprints: Record<string, string>;
	/** Ids of the stories their files leave out of a comparison. */
	skipped: string[];
	/** Paths of the files that do not load. */
	broken: string[];
	/** How many widths each story is drawn at. */
	widths: number;
	/** Why the stories could not be read. */
	fatal?: string;
}

/**
 * Sums up each story of the app in `root`, with the frames its file answers. One that does not
 * render has none, nor one of a file with a frame that reads its address, since an island can ask for
 * any address.
 *
 * @param root - Absolute path of the app's folder.
 */
export async function fingerprintStories(
	root: string,
	{ paths, widths, top, now, allowUnknown }: FingerprintOptions,
): Promise<FingerprintReport> {
	stopClock(now);
	let report: FingerprintReport = { fingerprints: {}, skipped: [], broken: [], widths: 0 };
	let project = new Project(root);
	let config = await project.config();
	if (isFailure(config)) return { ...report, fatal: `${CONFIG_FILE}: ${config.error.message}` };
	let pixels = readWidths(widths, config.data.viewports);
	if (isFailure(pixels)) return { ...report, fatal: pixels.error.message };
	report.widths = pixels.data.length;
	let selection = await findStories(project, paths);
	if (selection.unknown.length > 0 && !allowUnknown) {
		return { ...report, fatal: selection.unknown.map(describeUnknown).join("\n") };
	}

	let files = new PageFiles(root, top);
	let shared = [await files.hash("/styles.css"), await hashFolder(config.data.public)].join();
	for (let file of selection.files) {
		if (file.error) report.broken.push(file.path);
		let canVary = Object.values(file.frames).some((render) => render.length > 0);
		for (let { id } of file.stories) {
			if (file.skipDiff.includes(id)) {
				report.skipped.push(id);
				continue;
			}
			let hrefs = [storyHref(id)];
			for (let src of Object.keys(file.frames)) {
				hrefs.push(`${FRAME_PATH}?${new URLSearchParams({ src, story: id })}`);
			}
			let pages = canVary ? [] : await Promise.all(hrefs.map((href) => files.page(href)));
			let sums = pages.flatMap((page) => (isFailure(page) ? [] : [page.data]));
			let isWhole = sums.length === hrefs.length;
			report.fingerprints[id] = isWhole ? hash([shared, ...sums].join()) : "";
		}
	}
	return report;
}

/** What one version's server answers, each file read once. */
class PageFiles {
	#server: StoriesServer;
	#names: string[];
	#files = new Map<string, Promise<{ hash: string; addresses: string[] }>>();

	constructor(root: string, top: string) {
		this.#server = new StoriesServer(root);
		this.#names = [...new Set([encodeURI(top), top])];
	}

	/** The hash of a page with every file it, or a file of its own, names. */
	async page(href: string): Promise<Result<string, Error>> {
		let response = await this.#fetch(href);
		if (!response.ok) return failure(new Error(`${href} answers ${response.status}`));
		let html = await response.text();
		let seen = new Set<string>();
		let hashes: string[] = [];
		let next = addressesIn(html);
		while (next.length > 0) {
			let fresh = [...new Set(next)].filter((address) => !seen.has(address));
			for (let address of fresh) seen.add(address);
			let files = await Promise.all(fresh.map((address) => this.#read(address)));
			hashes.push(...files.map((file) => file.hash));
			next = files.flatMap((file) => file.addresses);
		}
		return success([hash(this.#strip(nameInOrder(html))), ...hashes].join());
	}

	/** The hash of one file. */
	async hash(href: string): Promise<string> {
		return (await this.#read(href)).hash;
	}

	#read(href: string): Promise<{ hash: string; addresses: string[] }> {
		let file = this.#files.get(href);
		if (file === undefined) {
			file = this.#load(href);
			this.#files.set(href, file);
		}
		return file;
	}

	async #load(href: string): Promise<{ hash: string; addresses: string[] }> {
		let response = await this.#fetch(href);
		let bytes = await response.bytes();
		let type = response.headers.get("content-type") ?? "";
		if (!/javascript|css/.test(type)) return { hash: hash(bytes), addresses: [] };
		let code = new TextDecoder().decode(bytes).replace(SOURCE_MAP, "");
		return {
			hash: hash(`${response.status} ${this.#strip(code)}`),
			addresses: addressesIn(code),
		};
	}

	/** Leaves out where the version is on disk. */
	#strip(text: string): string {
		return this.#names.reduce((rest, name) => rest.replaceAll(name, ""), text);
	}

	#fetch(href: string): Promise<Response> {
		return this.#server.fetch(new Request(new URL(href, "http://localhost")));
	}
}

/** Names each random id by its place, since Remix makes new ones every time. */
function nameInOrder(html: string): string {
	let ids = [...new Set(html.match(RANDOM_ID))];
	return ids.reduce((rest, id, index) => rest.replaceAll(id, `#${index}`), html);
}

/** The addresses of files a text names. */
function addressesIn(text: string): string[] {
	return text.match(ADDRESS) ?? [];
}

/** The hash of every file of a folder; the same for one that does not exist. */
async function hashFolder(folder: string): Promise<string> {
	let glob = new Bun.Glob("**/*");
	let sum = new Bun.CryptoHasher("sha1");
	try {
		for (let path of (await Array.fromAsync(glob.scan({ cwd: folder }))).sort()) {
			sum.update(path).update(await Bun.file(`${folder}/${path}`).bytes());
		}
	} catch {
		return "";
	}
	return sum.digest("hex");
}

function hash(content: string | Uint8Array): string {
	return new Bun.CryptoHasher("sha1").update(content).digest("hex");
}
