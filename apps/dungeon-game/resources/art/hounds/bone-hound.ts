/**
 * The dog of bones that fights beside the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { hound } from "./hound";

/** The bones of a dog that still wags its tail, with a cold light where its eyes were. */
export const BONE_HOUND = hound(
	{
		o: "#28222c",
		b: "#e4dcc4",
		w: "#b0a488",
		e: "#a0fff0",
		g: "#38c0b0",
		n: "#28222c",
	},
	{
		side: [
			".............oo.....",
			"oo..........obboo...",
			"obo.........obbbbo..",
			".obo.......obbgebbo.",
			"..obo......obbbbbbno",
			"...obooooooobobobo..",
			"..obbwbwbwbwboooo...",
			"..obbobobobobo......",
			"..owbobobobobo......",
			"..obboo.o.o.obbo....",
		],
		down: [
			".oo....oo.",
			"obbooooobo",
			"obbbbbbbbo",
			"obegbbgebo",
			".obbbbbbo.",
			".obwnnwbo.",
			"..obwwbo..",
			".oboboobo.",
			".owobbowo.",
			".oboboobo.",
		],
		up: [
			".oo....oo.",
			"obbooooobo",
			"obbbbbbbbo",
			".obbbbbbo.",
			"..oobboo..",
			".oboboobo.",
			".owobbowo.",
			".oboboobo.",
			".owobbowo.",
			".obbowobo.",
		],
	},
);
