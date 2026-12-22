/**
 * Tests of the visit a browser is on: when it starts and ends, whose it is, and that no response
 * other people may get carries it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRouter } from "remix/router";
import { expect, test } from "vitest";

import { createVisitCookie, visit, Visit } from "~/app/http/middleware/visit";

const COOKIE = createVisitCookie("secret", false);

/** What a browser sends when somebody opens a page. */
const PAGE = { Accept: "text/html,application/xhtml+xml" };

/** Sends a request to a handler that acts on the visit, and reads what the cookie becomes. */
async function send(
	headers: Record<string, string>,
	act: (visit: Visit) => void = () => {},
	response = new Response("ok"),
): Promise<string | null | undefined> {
	let router = createRouter({ middleware: [visit(COOKIE)] });
	router.get("/", (ctx) => {
		act(ctx.visit);
		return response;
	});
	let answer = await router.fetch(new Request("https://auth.example.com/", { headers }));
	let [header] = answer.headers.getSetCookie();
	return header === undefined ? undefined : await COOKIE.parse(header.split(";")[0] ?? "");
}

/** The headers of a browser that is on a visit already. */
async function on(value: string): Promise<Record<string, string>> {
	return { ...PAGE, Cookie: (await COOKIE.serialize(value)).split(";")[0] ?? "" };
}

test("the first page load starts a visit that belongs to nobody", async () => {
	expect(await send(PAGE)).toMatch(/^[\da-f-]{36}$/);
});

test("a request that is not for a page starts none", async () => {
	let id: string | null = "unset";
	let cookie = await send({ Accept: "application/json" }, (current) => {
		id = current.idFor("ada");
	});

	expect(id).toBeNull();
	expect(cookie).toBeUndefined();
});

test("a visit goes on, and nothing is written while it stays the same", async () => {
	let ids: (string | null)[] = [];
	let cookie = await send(await on("one.ada"), (current) => {
		ids.push(current.idFor(null), current.idFor("ada"));
	});

	expect(ids).toEqual(["one", "one"]);
	expect(cookie).toBeUndefined();
});

test("the first person to act makes it theirs, with what came before", async () => {
	let ids: (string | null)[] = [];
	let cookie = await send(await on("one"), (current) => {
		ids.push(current.idFor(null), current.idFor("ada"));
	});

	expect(ids).toEqual(["one", "one"]);
	expect(cookie).toBe("one.ada");
});

test("somebody else in the same browser begins another", async () => {
	let id: string | null = null;
	let cookie = await send(await on("one.ada"), (current) => {
		id = current.idFor("grace");
	});

	expect(id).not.toBe("one");
	expect(cookie).toBe(`${id}.grace`);
});

test("ending it clears the cookie and keeps the id for the rest of the request", async () => {
	let id: string | null = null;
	let cookie = await send(await on("one.ada"), (current) => {
		current.end();
		id = current.idFor("ada");
	});

	expect(id).toBe("one");
	expect(cookie).toBe("");
});

test("a response a cache may share carries no visit", async () => {
	let picture = new Response("ok", { headers: { "Cache-Control": "public, max-age=300" } });

	expect(await send(PAGE, undefined, picture)).toBeUndefined();
});
