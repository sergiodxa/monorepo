/**
 * Checks that a match is the same wherever it is played: same seed and commands, same match.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { SOURCES } from "~/app/services/packs";
import { matchOf, play } from "~/app/test/computers";

test.each(SOURCES.map((source) => [source.id, source] as const))(
	"%s: the same seed gives the same match, and another one a different match",
	{ timeout: 30_000 },
	(_, source) => {
		let [one, two, other] = [matchOf(source), matchOf(source), matchOf(source, "other")];
		expect(one.hash()).toBe(two.hash());
		expect(one.hash()).not.toBe(other.hash());
		for (let match of [one, two]) play(match, 6);
		expect(one.hash()).toBe(two.hash());
	},
);
