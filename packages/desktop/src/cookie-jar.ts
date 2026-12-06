/**
 * The cookies the window holds. WebKit keeps no cookies for a custom scheme, so the
 * bridge stores each `Set-Cookie` here and sends the matching ones on the next request.
 * Cookies with an expiry outlive a quit in storage; session cookies end with the process.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess, wrap } from "@sdxc/result";
import * as s from "remix/data-schema";
import { Cookie } from "remix/headers/cookie";
import { SetCookie } from "remix/headers/set-cookie";

import type { KeyValueStorage } from "./storage.js";

import { createMemoryStorage } from "./storage.js";

/** The storage key persistent cookies are written under. */
const COOKIES_KEY = "cookies";

/** The stored shape, checked on every load because the disk outlives any one build. */
const STORED_COOKIES = s.array(
	s.object({ name: s.string(), value: s.string(), path: s.string(), expires: s.number() }),
);

/** One cookie the jar holds. `expires` is a time in milliseconds, or `null` for the session. */
interface StoredCookie {
	name: string;
	value: string;
	path: string;
	expires: number | null;
}

/** Remembers `Set-Cookie` headers and answers the `Cookie` header a request should carry. */
export interface CookieJar {
	/** The `Cookie` header for a request to `url`, or `null` when no cookie applies. */
	header(url: URL): string | null;
	/** Applies each `Set-Cookie` value a response to `url` sent, in order. */
	store(url: URL, setCookies: readonly string[]): void;
}

/**
 * A jar whose persistent cookies live in `storage`. Domains are not compared,
 * because the window has one origin; paths are, as a browser compares them.
 *
 * @param now The clock expiry is measured against, in milliseconds.
 */
export function createCookieJar(
	storage: KeyValueStorage = createMemoryStorage(),
	now: () => number = Date.now,
): CookieJar {
	let cookies = new Map<string, StoredCookie>();
	for (let cookie of load(storage)) cookies.set(keyOf(cookie), cookie);

	/** Drops every cookie past its expiry, so neither a request nor the disk sees it. */
	function sweep() {
		let time = now();
		for (let [key, cookie] of cookies) {
			if (cookie.expires !== null && cookie.expires <= time) cookies.delete(key);
		}
	}

	return {
		header(url) {
			sweep();
			let matching = [...cookies.values()]
				.filter((cookie) => pathMatches(url.pathname, cookie.path))
				.sort((a, b) => b.path.length - a.path.length);
			if (matching.length === 0) return null;
			return new Cookie(
				matching.map((cookie): [string, string] => [cookie.name, cookie.value]),
			).toString();
		},
		store(url, setCookies) {
			for (let value of setCookies) {
				let cookie = fromSetCookie(new SetCookie(value), url, now());
				if (cookie) cookies.set(keyOf(cookie), cookie);
			}
			sweep();
			save(storage, [...cookies.values()]);
		},
	};
}

/**
 * The cookie a `Set-Cookie` describes. `Max-Age` wins over `Expires`, and a cookie
 * without a `Path` belongs to the directory of the URL that set it.
 */
function fromSetCookie(setCookie: SetCookie, url: URL, time: number): StoredCookie | null {
	if (!setCookie.name) return null;
	let path = setCookie.path?.startsWith("/") ? setCookie.path : defaultPath(url.pathname);
	return {
		name: setCookie.name,
		value: setCookie.value ?? "",
		path,
		expires: expiryOf(setCookie, time),
	};
}

/** When the cookie ends in milliseconds, or `null` when it lasts for the session. */
function expiryOf(setCookie: SetCookie, time: number): number | null {
	if (setCookie.maxAge !== undefined) return time + setCookie.maxAge * 1000;
	if (setCookie.expires !== undefined) return setCookie.expires.getTime();
	return null;
}

/** The directory of `pathname`, the path a cookie set without one is scoped to. */
function defaultPath(pathname: string): string {
	let slash = pathname.lastIndexOf("/");
	return slash <= 0 ? "/" : pathname.slice(0, slash);
}

/** Whether a cookie scoped to `cookiePath` is sent with a request for `pathname`. */
function pathMatches(pathname: string, cookiePath: string): boolean {
	if (pathname === cookiePath) return true;
	if (!pathname.startsWith(cookiePath)) return false;
	return cookiePath.endsWith("/") || pathname.charAt(cookiePath.length) === "/";
}

/** Cookies with the same name and path replace each other. */
function keyOf(cookie: StoredCookie): string {
	return `${cookie.path}\u0000${cookie.name}`;
}

/** The persistent cookies in `storage`, or none when the value cannot be read. */
function load(storage: KeyValueStorage): StoredCookie[] {
	let raw = storage.getItem(COOKIES_KEY);
	if (raw === null) return [];
	let parsed = wrap((): unknown => JSON.parse(raw));
	if (!isSuccess(parsed)) return [];
	let result = s.parseSafe(STORED_COOKIES, parsed.data);
	return result.success ? result.value : [];
}

/** Writes the cookies that carry an expiry; session cookies stay in memory only. */
function save(storage: KeyValueStorage, cookies: StoredCookie[]) {
	let persistent = cookies.filter((cookie) => cookie.expires !== null);
	if (persistent.length === 0) storage.removeItem(COOKIES_KEY);
	else storage.setItem(COOKIES_KEY, JSON.stringify(persistent));
}
