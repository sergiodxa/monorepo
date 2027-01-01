/**
 * Tests the stories server over HTTP, running under Bun against an app on disk: what each path
 * answers, what a story's page is made of, and that saving a file brings open pages up to date.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { spawn } from "node:child_process";
import { once } from "node:events";
import { rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";

import { afterAll, beforeAll, expect, test } from "vitest";

import { APP_FILES, BROKEN_FILES, writeApp } from "../app.cases.js";

import type { ChildProcess } from "node:child_process";

let root = "";
let origin = "";
let server: ChildProcess;

beforeAll(async () => {
	root = writeApp({ ...APP_FILES, ...BROKEN_FILES });
	let entry = join(import.meta.dirname, "../process.ts");
	server = spawn("bun", ["--watch", "--no-clear-screen", entry, "serve", "0"], { cwd: root });
	origin = await started();
}, 20_000);

afterAll(() => {
	server.kill();
});

/** The address the server prints once it listens, at first and after each restart. */
async function started(): Promise<string> {
	let output = "";
	return new Promise((resolve) => {
		server.stdout!.on("data", function read(chunk) {
			output += String(chunk);
			let address = /http:\S+/.exec(output)?.[0];
			if (address === undefined) return;
			server.stdout!.off("data", read);
			resolve(address);
		});
	});
}

/** One path's answer. */
async function get(path: string) {
	let response = await fetch(origin + path);
	return { status: response.status, body: await response.text() };
}

test("lists every story and opens the one in the URL", async () => {
	let { status, body } = await get("/?story=views/counter/many&width=narrow&scheme=dark");
	expect(status).toBe(200);
	expect(body).toContain('src="/stories/views/counter/many"');
	expect(body).toContain("320px");
	expect(body).toContain("views/page");
	expect(body).toContain("failed");
});

test("renders a part of a page in the layout, with the stylesheet and the island's script", async () => {
	let { status, body } = await get("/stories/views/counter/many");
	expect(status).toBe(200);
	expect(body).toMatch(/<main id="layout">.*99.*<\/main>/s);
	expect(body).toContain("<title>many</title>");
	expect(body).toContain("/styles.css");
	let island = /\/assets\/[^"\\]*counter[^"\\]*/.exec(body)?.[0];
	expect((await get(island ?? "/missing")).body).toContain("Counter");
	expect((await get("/styles.css")).body).toContain("--accent");
	expect((await get("/story.js")).status).toBe(200);
});

test("keeps the address of a public file a stylesheet names", async () => {
	expect((await get("/styles.css")).body).toMatch(/background: url\("?\/logo\.svg"?\)/);
	expect((await get("/logo.svg")).status).toBe(200);
});

test("keeps the document a full page renders", async () => {
	let { body } = await get("/stories/views/page/whole");
	expect(body).toContain("<title>Whole page</title>");
	expect(body).not.toContain('id="layout"');
	expect(body.match(/<html/g)).toHaveLength(1);
	expect(body).toContain("/styles.css");
});

test("shows a story right to left, whatever its page declares", async () => {
	let rtl = await get("/stories/views/counter/zero?dir=rtl");
	expect(rtl.body).toContain('<html lang="en" dir="rtl">');
	expect((await get("/stories/views/page/arabic")).body).toContain('dir="rtl"');
	let ltr = await get("/stories/views/page/arabic?dir=ltr");
	expect(ltr.body.match(/<html[^>]*>/)?.[0]).toMatch(/^<html lang="ar" dir="ltr">$/);
	expect((await get("/?story=views/counter/zero&dir=rtl")).body).toContain(
		'src="/stories/views/counter/zero?dir=rtl"',
	);
});

test("serves the stylesheet an island imports", async () => {
	let { body } = await get("/stories/views/counter/zero");
	let island = /\/assets\/[^"\\]*counter[^"\\]*/.exec(body)?.[0];
	let sheet = /\/assets\/[^"]*counter\.css/.exec((await get(island ?? "/missing")).body)?.[0];
	expect((await get(sheet ?? "/missing")).body).toContain("teal");
});

test("serves the JSON, the text and the worker's address an island imports", async () => {
	let { body } = await get("/stories/views/counter/zero");
	let island = /\/assets\/[^"\\]*counter[^"\\]*/.exec(body)?.[0];
	let script = (await get(island ?? "/missing")).body;
	expect(script).toContain("4321");
	expect(script).toContain("Counted by hand");
	let worker = /\/assets\/[^"]*worker\.js/.exec(script)?.[0];
	expect((await get(worker ?? "/missing")).body).toContain("working");
});

test("names the route a frame would load", async () => {
	expect((await get("/stories/views/frame/framed")).body).toContain("/activity");
	expect((await get("/frame?src=/activity")).body).toContain("/activity");
});

test("answers a frame with what the story's file has for it", async () => {
	expect((await get("/stories/views/frame/answered")).body).toMatch(/Bill for .*40.* hours/);
	expect((await get("/stories/views/frame/nested")).body).toMatch(/Bill for .*3.* hours/);
	let reloaded = await get("/frame?src=/bill%3Fhours%3D55&story=views/frame/answered");
	expect(reloaded.body).toMatch(/Bill for .*55.* hours/);
	expect((await get("/frame?src=/bill&story=views/card/none")).body).toContain("Frame: ");
});

test("shows what failed in the story's place and keeps the others", async () => {
	let thrown = await get("/stories/views/throws/bad");
	expect(thrown.status).toBe(500);
	expect(thrown.body).toContain("No invoices given");
	expect((await get("/stories/views/throws/fine")).status).toBe(200);
	let unloaded = await get("/stories/views/missing");
	expect(unloaded.status).toBe(500);
	expect(unloaded.body).toContain("./gone");
});

test("serves static files, and nothing outside their folder", async () => {
	expect((await get("/logo.svg")).body).toContain("<svg");
	expect((await get("/..%2fpackage.json")).status).toBe(404);
	expect((await get("/stories/views/unknown")).status).toBe(404);
	expect((await get("/invoices")).status).toBe(404);
});

test("refuses a request made through another hostname", async () => {
	let sent = request(origin, { headers: { host: "attacker.com" } }).end();
	let [response] = await once(sent, "response");
	expect(response.statusCode).toBe(403);
	response.resume();
});

test("restarts on save, which closes the socket open pages listen on", async () => {
	let socket = new WebSocket(`${origin.replace("http", "ws")}/reload`);
	await once(socket, "open");
	let closed = once(socket, "close");
	let restarted = started();
	writeFileSync(
		join(root, "views/throws.stories.tsx"),
		`export default { bad: () => <p>Fixed now</p> };`,
	);
	await closed;
	origin = await restarted;
	expect((await get("/stories/views/throws/bad")).body).toContain("Fixed now");
});

/** The system starts to watch a folder some time after the server asks, so the file is made again. */
test("tells open pages about a new story file", async () => {
	let socket = new WebSocket(`${origin.replace("http", "ws")}/reload`);
	await once(socket, "open");
	let told = once(socket, "message");
	let path = join(root, "views/late.stories.tsx");
	let isTold = false;
	while (!isTold) {
		rmSync(path, { force: true });
		writeFileSync(path, `export default { late: () => <p>Late</p> };`);
		isTold = await Promise.race([told.then(() => true), setTimeout(500, false)]);
	}
	expect((await get("/stories/views/late/late")).body).toContain("Late");
});
