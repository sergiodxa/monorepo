/**
 * Tests the filter: whole words only, the disguises people type, accents, what counts as abuse,
 * masking that keeps the text's length, excepted words, and time that grows with the text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { ENGLISH } from "./en.js";
import { SPANISH } from "./es.js";

import { createProfanityFilter } from "./index.js";

/** Both shipped languages, as an app with readers in either uses them. */
const FILTER = createProfanityFilter({ lists: [ENGLISH, SPANISH] });

describe("mask", () => {
	test("keeps the first letter and the text's length", () => {
		expect(FILTER.mask("Oh. Shit.")).toBe("Oh. S***.");
		expect(FILTER.mask("What the FUCK, that bitch!")).toBe("What the F***, that b****!");
		expect(FILTER.mask("Menudo hijo de puta.")).toBe("Menudo h*** ** ****.");
	});

	test.each([
		["sh1t", "s***"],
		["$hit", "$***"],
		["fuuuuck", "f******"],
		["f.u.c.k", "f******"],
		["s h i t", "s * * *"],
		["fu\u200bck", "f****"],
		["sh\u0301it", "s****"],
		["shit$$$x", "s*****$x"],
		["shit$x", "s***$x"],
		["$$$hit", "$*****"],
		["x$hit x$shit", "x$hit x$s***"],
		["SH1TT 9shit shit9", "S**** 9shit shit9"],
		["“shit” é shit", "“s***” é s***"],
		["fag fagg faggot", "f** f*** f*****"],
		["kill\n  yourself", "k***\n  ********"],
		["f\nu\nc\nk", "f\nu\nc\nk"],
		["f..u..c..k", "f..u..c..k"],
		["𝒳 shit 😭shit😭", "𝒳 s*** 😭s***😭"],
		["_shit_", "_s***_"],
		["shit!!!", "s***!!!"],
	])("reads %j as the word it stands for", (written, masked) => {
		expect(FILTER.mask(written)).toBe(masked);
	});

	test.each([
		"Scunthorpe, Penistone and Dickens",
		"The Hancocks assassinated a cockatrice near the class",
		"Push it, then hit the shift key. As shown, it is his hit.",
		"Damn, that bloody hell of a match!",
		"The night in Niger, a spicy snack and a Pakistani friend",
		"Un cono, dos años, una disputa y la computadora reputada",
		"Coger una concha en la playa, el forro del abrigo y una polla en el corral",
		"La zorra, el bicho y García calculó el cálculo de un artículo",
		"Room 5417, chapter 88, 1-2-3",
		"f*ck already hides itself",
	])("leaves %j as written", (text) => {
		expect(FILTER.mask(text)).toBe(text);
	});

	test.each([
		["Qué boludo, la concha de tu hermana", "Qué b*****, la c***** ** ** *******"],
		["conchetumare, weón", "c***********, w***"],
		["No seas cojudo, huevon", "No seas c*****, h*****"],
		["hijueputa malparidos", "h******** m*********"],
		["Vaya soplapollas, manda cojones", "Vaya s**********, manda c******"],
		["Mamagüevo, comemierda", "M********, c*********"],
	])("reads the Spanish of each region in %j", (written, masked) => {
		expect(FILTER.mask(written)).toBe(masked);
	});

	test("takes a word with or without its accent, however the accent is encoded", () => {
		expect(FILTER.mask("cabrón cabron")).toBe("c***** c*****");
		expect(FILTER.mask("cabrón".normalize("NFD"))).toBe("c******");
		expect(FILTER.mask("coño")).toBe("c***");
		expect(FILTER.mask("coño".normalize("NFD"))).toBe("c****");
	});
});

describe("find", () => {
	test("tells abuse from swearing, with each word as written and where it starts", () => {
		expect(FILTER.find("Shit, go k.y.s now")).toEqual([
			{ kind: "swear", text: "Shit", index: 0 },
			{ kind: "abuse", text: "k.y.s", index: 9 },
		]);
	});

	test("takes a phrase whole when it starts with a listed word", () => {
		let filter = createProfanityFilter({ lists: [{ swears: ["puta", "puta madre"] }] });
		expect(filter.find("puta  madre").map((match) => match.text)).toEqual(["puta  madre"]);
	});

	test("reports a word on both kinds of list as abuse", () => {
		let filter = createProfanityFilter({ lists: [{ swears: ["frak"] }, { abuse: ["frak"] }] });
		expect(filter.find("frak").map((match) => match.kind)).toEqual(["abuse"]);
	});

	test("reads each text on its own, whatever the one before it held", () => {
		expect(FILTER.mask(`f${"u".repeat(30)}ck`)).toBe(`f${"*".repeat(32)}`);
		expect(FILTER.mask("a fuck, then fuck")).toBe("a f***, then f***");
	});

	test("answers the same every time it reads a text", () => {
		expect(FILTER.find("shit")).toEqual(FILTER.find("shit"));
		expect(FILTER.find("a kind comment")).toEqual([]);
	});
});

describe("the lists", () => {
	test("find every word they hold", () => {
		for (let list of [ENGLISH, SPANISH]) {
			for (let word of list.swears ?? []) {
				expect(FILTER.find(word)).toEqual([{ kind: "swear", text: word, index: 0 }]);
			}
			for (let word of list.abuse ?? []) {
				expect(FILTER.find(word)).toEqual([{ kind: "abuse", text: word, index: 0 }]);
			}
		}
	});

	test("give up an excepted word, whatever its case or accents", () => {
		let filter = createProfanityFilter({ lists: [ENGLISH, SPANISH], except: ["Dick", "cabron"] });
		expect(filter.mask("Dick the cabrón, a dickhead")).toBe("Dick the cabrón, a d*******");
	});

	test("take words of the app's own, read literally", () => {
		let filter = createProfanityFilter({ lists: [{ swears: ["c++", " Frak "] }] });
		expect(filter.mask("frak c++ ccc")).toBe("f*** c** ccc");
	});

	test("match nothing when empty", () => {
		expect(createProfanityFilter({ lists: [] }).find("shit")).toEqual([]);
	});
});

test("reads long repetitive text in time that grows with its length", () => {
	let hostile = [
		"s",
		"fu",
		"s ",
		"a!",
		"@",
		"\u200b",
		"sssshhhhiiii",
		"shit é ",
		"n\u0303",
		"kill  ",
	].map((part) => part.repeat(20_000));
	let start = performance.now();
	for (let text of hostile) FILTER.find(text);
	expect(performance.now() - start).toBeLessThan(2_000);
});

test("reads its first comment quickly, one with a curly quote or an emoji included", () => {
	let start = performance.now();
	let filter = createProfanityFilter({ lists: [ENGLISH, SPANISH] });
	expect(filter.mask("It’s shit 😭")).toBe("It’s s*** 😭");
	expect(performance.now() - start).toBeLessThan(1_000);
});
