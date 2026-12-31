/**
 * The book under the icon of every grimoire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";

import { trace } from "../icon-lines";

/** The cover of a grimoire, whose middle holds the sign of its element. */
const COVER: Grid = [
	"................",
	"...ccccccccccc..",
	"..cCCCCCCCCCCcd.",
	"..cCgCCCCCCgCcd.",
	"..cCCCCCCCCCCcw.",
	"..cCCCCCCCCCCcd.",
	"..cCCCCCCCCCCcw.",
	"..cCCCCCCCCCCcd.",
	"..cCCCCCCCCCCcw.",
	"..cCCCCCCCCCCcd.",
	"..cCCCCCCCCCCcw.",
	"..cCgCCCCCCgCcd.",
	"..cCCCCCCCCCCcw.",
	"..DDDDDDDDDDDdd.",
	"................",
	"................",
];

/** The cover of a book with a sign in its middle. */
export function stamped(sign: Grid): string[] {
	return trace((x, y) => {
		let mark = sign[y - 4]?.[x - 5] ?? ".";
		let key = mark === "." ? COVER[y]![x]! : mark;
		return key === "." ? null : key;
	});
}
