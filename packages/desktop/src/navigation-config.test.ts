/**
 * Tests for `window.navigation` at build time: the path pattern compiler, the checks that
 * refuse a config, and the compiled block `app.json` hands the host.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DurationInput } from "@sdxc/duration";

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { AppConfig, NavigationSpec, NavigationTarget } from "./config.js";

import {
	appJson,
	compileNavigation,
	compilePattern,
	navigationProblem,
} from "./navigation-config.js";

/** Two tabs, the navigation every test starts from. */
const TABS: NavigationSpec["tabs"] = {
	inbox: { label: "Inbox", symbol: "tray", href: "/inbox" },
	archive: { label: "Archive", symbol: "archivebox", href: "/archive" },
};

/** An app config whose window declares `navigation`. */
function app(navigation: Partial<NavigationSpec>, extra: Partial<AppConfig> = {}): AppConfig {
	return {
		name: "Mail",
		identifier: "com.example.mail",
		window: { navigation: { tabs: TABS, ...navigation } },
		...extra,
	};
}

/** Whether `match` compiles to a pattern matching `pathname`. */
function matches(match: string, pathname: string): boolean {
	let pattern = compilePattern(match);
	return isSuccess(pattern) && new RegExp(pattern.data).test(pathname);
}

describe("compilePattern", () => {
	test("matches one segment for each :name and leaves literal text literal", () => {
		expect(matches("/notes/:id/edit", "/notes/12/edit")).toBe(true);
		expect(matches("/notes/:id/edit", "/notes/12/13/edit")).toBe(false);
		expect(matches("/a.b", "/axb")).toBe(false);
		expect(matches("/a.b", "/a.b")).toBe(true);
	});

	test("matches the rest of the path for *, optional parts in parentheses and a trailing slash", () => {
		expect(matches("/files/*", "/files/a/b/c")).toBe(true);
		expect(matches("/files/*rest", "/files/a/b")).toBe(true);
		expect(matches("/notes(/:id)", "/notes")).toBe(true);
		expect(matches("/notes(/:id)", "/notes/3")).toBe(true);
		expect(matches("/inbox", "/inbox/")).toBe(true);
		expect(matches("/inbox", "/inboxes")).toBe(false);
	});

	test("reads a backslash as a literal character", () => {
		expect(matches("/price\\(usd\\)", "/price(usd)")).toBe(true);
		expect(matches("/a\\*", "/a*")).toBe(true);
		expect(matches("/a\\*", "/abc")).toBe(false);
	});

	test("refuses a pattern without a leading slash, with a query, or with unbalanced parentheses", () => {
		expect(isFailure(compilePattern("notes"))).toBe(true);
		expect(isFailure(compilePattern("/notes?x=1"))).toBe(true);
		expect(isFailure(compilePattern("/notes(/:id"))).toBe(true);
		expect(isFailure(compilePattern("/notes)"))).toBe(true);
		expect(isFailure(compilePattern("/notes/:"))).toBe(true);
		expect(isFailure(compilePattern("/notes\\"))).toBe(true);
	});
});

describe("navigationProblem", () => {
	test("accepts a config without navigation and one with valid rules", () => {
		expect(navigationProblem({ name: "Mail", identifier: "com.example.mail" })).toBeNull();
		let config = app({
			unloadAfter: "5 minutes",
			paths: [
				{ match: "/archive/*", open: "tab:archive" },
				{ match: "/compose", open: "sheet", width: 560, height: 420 },
				{ match: "/preferences/account", open: "settings" },
			],
		});
		config.settings = { account: { type: "page", href: "/preferences/account", label: "Account" } };

		expect(navigationProblem(config)).toBeNull();
	});

	test("refuses no tabs, a key with a colon and an href without a leading slash", () => {
		expect(navigationProblem(app({ tabs: {} }))).toMatch(/at least one tab/);
		expect(
			navigationProblem(app({ tabs: { "a:b": { label: "A", symbol: "tray", href: "/a" } } })),
		).toMatch(/without a colon/);
		expect(
			navigationProblem(app({ tabs: { a: { label: "A", symbol: "tray", href: "a" } } })),
		).toMatch(/must start with \//);
	});

	test("refuses an unreadable duration", () => {
		expect(navigationProblem(app({ unloadAfter: "soon" as DurationInput }))).toMatch(/unloadAfter/);
	});

	test("refuses a rule naming an unknown tab or target, a lone size, or a settings path no page has", () => {
		expect(navigationProblem(app({ paths: [{ match: "/x", open: "tab:spam" }] }))).toMatch(
			/paths\.0: tab:spam names no tab/,
		);
		expect(
			navigationProblem(app({ paths: [{ match: "/x", open: "popover" as NavigationTarget }] })),
		).toMatch(/is not a target/);
		expect(navigationProblem(app({ paths: [{ match: "/x", open: "sheet", width: 300 }] }))).toMatch(
			/go together/,
		);
		expect(navigationProblem(app({ paths: [{ match: "/x", open: "settings" }] }))).toMatch(
			/matches no settings page/,
		);
		expect(navigationProblem(app({ paths: [{ match: "x", open: "push" }] }))).toMatch(
			/must start with/,
		);
	});
});

describe("compileNavigation", () => {
	test("keeps the tabs in order, compiles each rule and unloads after ten minutes by default", () => {
		let compiled = compileNavigation({
			tabs: TABS,
			paths: [{ match: "/compose", open: "sheet", width: 560, height: 420 }],
		});

		expect(compiled).toEqual({
			style: "sidebar",
			unloadAfter: 600_000,
			tabs: [
				{ key: "inbox", label: "Inbox", symbol: "tray", href: "/inbox" },
				{ key: "archive", label: "Archive", symbol: "archivebox", href: "/archive" },
			],
			paths: [{ pattern: "^\\/compose\\/?$", open: "sheet", width: 560, height: 420 }],
		});
	});

	test("reads unloadAfter as a duration, and false as never", () => {
		expect(compileNavigation({ tabs: TABS, unloadAfter: "30 seconds" }).unloadAfter).toBe(30_000);
		expect(compileNavigation({ tabs: TABS, unloadAfter: false }).unloadAfter).toBe(0);
	});
});

describe("appJson", () => {
	test("passes a config without navigation through", () => {
		let config: AppConfig = {
			name: "Mail",
			identifier: "com.example.mail",
			window: { width: 900 },
		};

		expect(appJson(config)).toEqual(config);
	});

	test("turns window tabbing off for toolbar tabs", () => {
		let json = appJson(app({ style: "tabs" }));

		expect(json.window).toMatchObject({ tabbing: "disallowed", navigation: { style: "tabs" } });
	});
});
