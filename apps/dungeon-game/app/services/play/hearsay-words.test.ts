/**
 * The words of what the town tells: every sentence reads whole in both languages, agrees with the foe, and
 * what a notice says of a rumor that ended.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Claim, Telling } from "~/app/services/game/bestiary/state";

import { NEIGHBORS } from "~/app/services/game/bestiary/state";
import { GUILDMATES } from "~/app/services/game/guildmates/cast";

import { bestiaryNotice, tellingText } from "./hearsay-words";
import { LANGUAGES, translatorFor } from "./language";

const CLAIMS: ReadonlyArray<Claim> = [
	{ kind: "floor", floor: 12 },
	{ kind: "weak", damage: "fire" },
	{ kind: "resists", damage: "lightning" },
];

/** Something told of a foe. */
function telling(change: Partial<Telling>): Telling {
	let claim = { kind: "resists", damage: "fire" } as const;
	return { species: "wolf", by: "neighbor-1", day: 1, claim, standing: "rumor", ...change };
}

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	test("everybody has their own way to tell each thing, and it fits the window", () => {
		let texts = new Set<string>();
		for (let by of [...NEIGHBORS, ...GUILDMATES]) {
			let claims = by.startsWith("neighbor")
				? [...CLAIMS, { kind: "immune", damage: "light" } as const]
				: CLAIMS;
			for (let claim of claims) {
				for (let day of [0, 1, 2, 3, 4, 5]) {
					let text = tellingText(t, telling({ by, claim, day }));
					expect(text).not.toMatch(/[{}$]|bestiary\./);
					expect(text.length).toBeLessThan(150);
					texts.add(text);
				}
			}
		}
		expect(texts.size).toBe(NEIGHBORS.length * 4 * 6 + GUILDMATES.length * 3 * 3);
	});
});

test("Spanish agrees with the gender of the foe", () => {
	let t = translatorFor("es");
	let of = (species: "wolf" | "spider") => tellingText(t, telling({ species, day: 1 }));
	expect(of("wolf")).toContain("Los lobos aguantan el fuego");
	expect(of("spider")).toContain("Las arañas aguantan el fuego");
});

test("a notice says whether the neighbor was right", () => {
	let ended = (standing: "right" | "wrong") =>
		bestiaryNotice({ kind: "rumor-ended", tellings: [telling({ standing })] })!;
	expect(ended("right")(translatorFor("es"))).toBe("Tomé tenía razón: el lobo resiste el fuego.");
	expect(ended("wrong")(translatorFor("es"))).toBe(
		"Tomé se equivocaba: eso de que el lobo resiste el fuego no es cierto.",
	);
	expect(ended("wrong")(translatorFor("en"))).toBe(
		"Tomé was wrong: it is not true that the wolf resists fire.",
	);
	expect(bestiaryNotice({ kind: "talked" })).toBeNull();
});
