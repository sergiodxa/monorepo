/**
 * Pins the case filters to what composing `@sdxc/strings` answers, over names in every case,
 * nested names, repeated and trailing separators, whitespace, accents and seeded random names,
 * so the single-pass versions can only ever be faster.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { camelize, dasherize, underscore } from "@sdxc/strings";
import { describe, expect, test } from "vitest";

import { FILTERS } from "./filters.js";

/** A segment in snake case, composed from `@sdxc/strings`. */
function snake(segment: string): string {
	return underscore(segment.trim().replaceAll(/[\s-]+/g, "_"));
}

/** Each case filter on one segment, composed from `@sdxc/strings`. */
const COMPOSED: Readonly<Record<string, (segment: string) => string>> = {
	camel: (segment) => camelize(snake(segment)),
	pascal: (segment) => camelize(snake(segment), { upperFirst: true }),
	kebab: (segment) => dasherize(snake(segment)),
	snake,
};

/** Names a person types, and the shapes that decide where a word starts. */
const NAMES = [
	"",
	"/",
	"a",
	"A",
	"user-profile",
	"userProfile",
	"UserProfile",
	"user_profile",
	"User Profile",
	"HTTPRequest",
	"parseHTTP",
	"parseHTTPRequest2Fast",
	"v2API",
	"2FA",
	"ABc",
	"users/show-page",
	"Users/ShowPage/",
	"/users//HTTPLog",
	" users / show page ",
	"--a--b--",
	"__a__b__",
	"a_-b",
	"a-_-b",
	"tab\tand\nline",
	"niño-Ágil",
	"ÁrbolGrande",
	"straße-Name",
	"a.b$c",
	"emoji-😀-name",
];

/** `count` names of random characters from a fixed seed, heavy on the ones that split words. */
function randomNames(count: number): string[] {
	let alphabet = "abzABZ019__--// é";
	let seed = 42;
	return Array.from({ length: count }, () => {
		let name = "";
		for (let length = (seed >>> 8) % 12; length >= 0; length--) {
			seed = (Math.imul(seed, 1_103_515_245) + 12_345) >>> 0;
			name += alphabet[(seed >>> 16) % alphabet.length];
		}
		return name;
	});
}

describe("case filters", () => {
	test.each(Object.keys(COMPOSED))("%s answers as @sdxc/strings does", (filter) => {
		for (let name of [...NAMES, ...randomNames(5_000)]) {
			let expected = name
				.split("/")
				.map((segment) => COMPOSED[filter]?.(segment))
				.join("/");
			expect([name, FILTERS[filter]?.(name)]).toEqual([name, expected]);
		}
	});
});
