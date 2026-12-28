/**
 * Checks that a match goes on from a copy as if nothing had happened, which saving a match and letting a
 * late player in depend on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { SOURCES } from "~/app/services/packs";
import { matchOf, play } from "~/app/test/computers";

import { Match } from "./match";

test.each(SOURCES.map((source) => [source.id, source] as const))(
	"%s: a match goes on from a copy",
	{ timeout: 30_000 },
	(_, source) => {
		let match = matchOf(source);
		play(match, 5);
		let copy = Match.restore(match.world.pack, structuredClone(match.snapshot()));
		expect(copy.hash()).toBe(match.hash());
		for (let one of [match, copy]) play(one, 3);
		expect(copy.hash()).toBe(match.hash());
	},
);
