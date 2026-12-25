/**
 * Keeps a whole copy of the game on the device, so it opens and plays without a connection. A copy belongs
 * to one build: its page goes in last, so the service worker only ever opens a copy that is complete,
 * and an earlier one stays until a later one is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";

/** What the name of every copy starts with; the service worker looks for the same. */
export const COPY_PREFIX = "dungeon-game:";

/** Where the build lists its files. */
export const FILES_HREF = "/offline.json";

/** Where the service worker is: at the root, so it can answer for the game's page. */
const WORKER_HREF = "/service-worker.js";

/** The list a build writes. */
const LIST = s.object({ files: s.array(s.string()) });

/**
 * Registers the service worker and keeps the build being served. A browser that refuses either, or a
 * connection that drops halfway, leaves the game as it was, and the next visit tries again.
 */
export async function keepOffline(): Promise<void> {
	let registered = await wrap(() => navigator.serviceWorker.register(WORKER_HREF));
	if (isFailure(registered)) return;
	await wrap(() => keepCopy(document.documentElement.dataset.version ?? null));
}

/**
 * Keeps the build the server has now, and lets go of the others. The build the page runs stays too, since
 * it may still ask for files the server no longer has. When a deploy serves the page of one build and the
 * list of another, the copy waits for the next visit.
 */
export async function keepCopy(running: string | null): Promise<void> {
	let page = await fetch("/", { cache: "no-store" });
	let list = await readList();
	if (!page.ok || list === null) return;
	let shell = new DOMParser().parseFromString(await page.clone().text(), "text/html");
	let build = shell.documentElement.dataset.version;
	if (build === undefined) return;
	let code = linksOf(shell, 'link[rel="modulepreload"]');
	if (!code.every((href) => list.includes(href))) return;
	let name = `${COPY_PREFIX}${build}`;
	let copy = await caches.open(name);
	if ((await copy.match("/")) === undefined) {
		await copy.addAll([...new Set([...list, ...linksOf(shell, 'link[rel="stylesheet"]')])]);
		await copy.put("/", page);
	}
	let needed = new Set([name, `${COPY_PREFIX}${running}`]);
	for (let other of await caches.keys()) {
		if (other.startsWith(COPY_PREFIX) && !needed.has(other)) await caches.delete(other);
	}
}

/** Reads the files of the build being served, or null when the server gives no list. */
async function readList(): Promise<string[] | null> {
	let response = await fetch(FILES_HREF, { cache: "no-store" });
	if (!response.ok) return null;
	let list = await validate((await response.json()) as Record<string, unknown>, LIST);
	return isFailure(list) ? null : list.data.files;
}

/** The addresses some links of a page lead to. */
function linksOf(page: Document, selector: string): string[] {
	let links = [...page.querySelectorAll(selector)];
	return links.map((link) => link.getAttribute("href") ?? "").filter((href) => href !== "");
}
