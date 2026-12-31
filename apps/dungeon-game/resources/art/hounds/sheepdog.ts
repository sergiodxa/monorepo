/**
 * The sheepdog that fights beside the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { hound } from "./hound";

/** A sheepdog: black and white, with one ear that falls and a tail held high. */
export const SHEEPDOG = hound(
	{
		o: "#1c1822",
		b: "#4c4860",
		l: "#7c7898",
		w: "#f4ecdc",
		e: "#f8c858",
		n: "#201820",
	},
	{
		side: [
			".............oo.....",
			".oo.........obboo...",
			"owwo........obbbbo..",
			"obbo.......obbwebbo.",
			".obbo......obbwwwwno",
			"..obbooooooobwwwwoo.",
			"..obbblbbbblbwwwo...",
			"..obbbbbbbbbbwwwo...",
			"..obbbbbbbbbwwwo....",
			"..obboowwwooobbo....",
		],
		down: [
			".oo....oo.",
			"obbooooobo",
			"obbbwwbbbo",
			"obebwwbebo",
			".obwwwwbo.",
			".owwnnwwo.",
			"..owwwwo..",
			".obwwwwbo.",
			".obwwwwbo.",
			".obbwwbbo.",
		],
		up: [
			".oo....oo.",
			"obbooooobo",
			"obbbbbbbbo",
			".obbblbbo.",
			"..obwwbo..",
			".obbwwbbo.",
			".oblbbbbo.",
			".obbbbbbo.",
			".obbowobo.",
			".obbowobo.",
		],
	},
);
