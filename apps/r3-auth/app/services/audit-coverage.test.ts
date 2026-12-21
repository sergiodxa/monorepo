/**
 * Keeps the audit log complete. A form or endpoint that takes a POST has to record what it did,
 * itself or through a service it calls, or say here why there is nothing to record. An action
 * nobody records has to go.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vitest";

import { AUDIT_ACTIONS } from "~/app/models/audit-events";
import routes from "~/routes/web";

const APP = join(import.meta.dirname, "../..");

/** What a module contains when it records something. */
const RECORDS = /\.audit\.(?:person|admin|stranger|system)\(|saveAuditEvent\(/;

/** Controllers that take a POST and have nothing to record, with the reason. */
const NOTHING_TO_RECORD: Record<string, string> = {
	"app/http/controllers/account/verify-email-resend.ts":
		"mails a link and changes nothing; opening the link is recorded",
	"app/http/controllers/csp-reports.ts": "a report a browser sends by itself",
	"app/http/controllers/email-code/cancel.tsx": "goes back to the first step of signing in",
	"app/http/controllers/email-code/request.tsx":
		"mails a code to an address nobody proved yet; using the code is recorded",
	"app/http/controllers/oauth/introspect.ts": "an app checking a token, which changes nothing",
};

/** A file of the app, by its path from the app's folder. */
function read(path: string): string {
	return readFileSync(join(APP, path), "utf8");
}

/** The files a module imports from the services and responses. */
function helpersOf(source: string): string[] {
	return [...source.matchAll(/from "~\/(app\/(?:services|http\/responses)\/[^"]+)"/g)].flatMap(
		([, path]) => [`${path}.ts`, `${path}.tsx`].filter((file) => existsSync(join(APP, file))),
	);
}

/** Every route the router maps, with the controller it loads. */
const MAPPED = /\broutes\.([\w.]+),\s*lazy\(\s*\(\) => import\("~\/([^"]+)"\)/g;

/** Whether a route, or any route of a group, answers a POST. */
function takesPost(route: unknown): boolean {
	if (typeof route !== "object" || route === null) return false;
	if ("method" in route) return route.method === "POST" || route.method === "ANY";
	return Object.values(route).some(takesPost);
}

/** Every controller that answers a POST, as the router maps them. */
function postControllers(): string[] {
	let mapped = [...read("app/initializers/router.tsx").matchAll(MAPPED)];
	expect(mapped.length).toBeGreaterThan(50);
	return mapped
		.filter(([, name = ""]) => {
			let route = name
				.split(".")
				.reduce<unknown>((group, key) => Object(group)[key] as unknown, routes);
			return takesPost(route);
		})
		.flatMap(([, , module]) =>
			[`${module}.ts`, `${module}.tsx`].filter((file) => existsSync(join(APP, file))),
		)
		.sort();
}

test("every controller that takes a POST records what it did", () => {
	let silent = postControllers().filter((path) => {
		let source = read(path);
		return ![source, ...helpersOf(source).map(read)].some((text) => RECORDS.test(text));
	});

	expect(silent).toEqual(Object.keys(NOTHING_TO_RECORD).sort());
});

test("every action is recorded somewhere", () => {
	let sources = globSync("app/**/*.{ts,tsx}", { cwd: APP })
		.filter((path) => !path.includes(".test.") && path !== "app/models/audit-events.ts")
		.map(read)
		.join("\n");

	expect(AUDIT_ACTIONS.filter((action) => !sources.includes(`"${action}"`))).toEqual([]);
});
