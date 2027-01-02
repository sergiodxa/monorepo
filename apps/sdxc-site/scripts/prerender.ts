/**
 * Writes every bundle GET page into the client asset directory after `vp build`, so
 * Cloudflare can serve those files without invoking the Worker. Live paths stay off disk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { isStaticPath, staticFilePath } from "~/config/static-assets";

/** The app root, which the preview server and the asset directory sit under. */
const APP = dirname(dirname(fileURLToPath(import.meta.url)));

/** Where `vp build` writes the files Cloudflare serves as assets. */
const CLIENT = join(APP, ".cloudflare", "output", "v0", "workers", "default", "assets");

/** The preview origin the crawl reads. */
const ORIGIN = "http://127.0.0.1:4319";

/** How long to wait for the preview server to answer. */
const READY_MS = 60_000;

/** Seeds the crawl with every public surface the sitemap may omit. */
const SEEDS = [
	"/",
	"/philosophy",
	"/showcase",
	"/security",
	"/maintenance",
	"/sponsors",
	"/docs",
	"/docs/releases/changelog",
	"/pkg",
	"/schemas",
	"/llms.txt",
	"/sitemap.xml",
	"/rss.xml",
	"/search.json",
	"/robots.txt",
	"/schemas/health.json",
	"/schemas/pixel-art/v1.json",
	"/schemas/kit-config/v1.json",
	"/schemas/kit-lock/v1.json",
];

/**
 * Starts `vp preview`, crawls every stored path, writes the files, and stops the server.
 */
async function prerender(): Promise<void> {
	let preview = spawn("bunx", ["vp", "preview", "--host", "127.0.0.1", "--port", "4319"], {
		cwd: APP,
		stdio: "ignore",
		detached: true,
		env: { ...process.env, WRANGLER_INSPECTOR_PORT: "9232" },
	});
	try {
		await waitForPreview();
		let paths = await crawl();
		for (let path of paths) await writePath(path);
		await writePath("/this-page-does-not-exist", "404.html");
	} finally {
		stopPreview(preview);
	}
}

/**
 * Stops the preview process group. The crawl is already written when this runs, so a
 * group that has already exited is left alone.
 *
 * @param preview The detached preview process.
 */
function stopPreview(preview: ChildProcess): void {
	if (preview.pid === undefined) return;
	try {
		process.kill(-preview.pid, "SIGTERM");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error;
	}
}

/** Waits until the preview server answers `/health` or the budget runs out. */
async function waitForPreview(): Promise<void> {
	let deadline = Date.now() + READY_MS;
	while (Date.now() < deadline) {
		try {
			let response = await fetch(`${ORIGIN}/health`);
			if (response.ok) return;
		} catch {
			await Bun.sleep(0);
		}
		await Bun.sleep(250);
	}
	throw new Error("preview server did not start");
}

/**
 * Walks same-origin links from the seed paths and keeps every stored address, plus each
 * page's `.md` twin when the Worker answers one.
 */
async function crawl(): Promise<string[]> {
	let pending = [...SEEDS];
	let seen = new Set<string>();
	let stored: string[] = [];

	while (pending.length > 0) {
		let path = pending.pop();
		if (path === undefined || seen.has(path)) continue;
		seen.add(path);
		if (!isStaticPath(path) && path !== "/showcase") continue;

		let response = await fetch(`${ORIGIN}${path}`, { redirect: "manual" });
		if (response.status !== 200) continue;
		if (isStaticPath(path)) stored.push(path);

		let type = response.headers.get("content-type") ?? "";
		if (!type.includes("text/html")) continue;
		let html = await response.text();
		for (let href of linksIn(html)) {
			if (!seen.has(href)) pending.push(href);
		}
		if (isStaticPath(path) && !path.endsWith(".md")) {
			let twin = path === "/" ? "/index.md" : `${path}.md`;
			if (!seen.has(twin)) pending.push(twin);
		}
	}

	return stored;
}

/** Same-origin paths a page links, without a query or a hash. */
function linksIn(html: string): string[] {
	let found: string[] = [];
	for (let match of html.matchAll(/\shref="(\/[^"]*)"/g)) {
		let href = match[1];
		if (href === undefined) continue;
		let path = href.split("#")[0]?.split("?")[0] ?? "";
		if (path.startsWith("/assets/")) continue;
		found.push(path);
	}
	return found;
}

/**
 * Fetches one path and writes its body under the client directory.
 *
 * @param path The address to fetch.
 * @param file The file name to write, defaulting to the path's stored name.
 */
async function writePath(path: string, file = staticFilePath(path)): Promise<void> {
	let response = await fetch(`${ORIGIN}${path}`);
	if (path !== "/this-page-does-not-exist" && response.status !== 200) return;
	let target = join(CLIENT, file);
	mkdirSync(dirname(target), { recursive: true });
	writeFileSync(target, Buffer.from(await response.arrayBuffer()));
}

await prerender();
