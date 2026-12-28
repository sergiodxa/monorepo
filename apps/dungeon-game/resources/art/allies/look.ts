/**
 * What the drawings of an ally are made of, and the sign that tells its spell now sends it somewhere.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Condition } from "../creatures/creature";
import type { Drawing } from "../item";
import type { Grid, Palette } from "../sprite";
import type { CreatureId } from "../studio/sheet";

/**
 * How an ally looks: as one of the creatures, as the character once more, or with a walk of its own and what
 * it holds in its hands.
 */
export interface AllyLook {
	/** The color that tells its orders apart, pale enough to read over any floor and in the dark. */
	light: string;
	/** Its face for the status, eight pixels wide. */
	face: Drawing;
	/** The creature it is drawn as, whose sheet is painted while its spell is known. */
	creature?: CreatureId;
	/** The other ways that creature looks in a fight, each with a sheet painted at the same time. */
	conditions?: ReadonlyArray<Condition>;
	/** Whether it is drawn as the character, with their own body, clothes and gear. */
	isTwin?: boolean;
	/** The four frames of its walk, at 16 by 24 pixels. */
	walk?: { palette: Palette; frames: ReadonlyArray<Grid> };
	/** What flies off it at a hit, for one that is not of bone or stone. */
	bits?: ReadonlyArray<string>;
	/** The color of the thread it leaps along, for one that goes from foe to foe on it instead of as lightning. */
	thread?: string;
	/**
	 * What it carries, by name: what it points with looks to the right, and the rest stands. An ally that
	 * never walks is drawn whole here, by the side it looks at.
	 */
	held?: Readonly<Record<string, Drawing>>;
}

/** The arrow over the icon of a spell whose button sends its ally instead of calling it. */
export const SEND_BADGE: Drawing = {
	palette: { o: "#0a0818", y: "#ffdf6a", w: "#fffbe0" },
	grid: [
		"....ooo...",
		"....oyoo..",
		"ooooowyoo.",
		"owwwwwwyoo",
		"owwwwwwwyo",
		"owyyyyyyoo",
		"oooooyyoo.",
		"....oyoo..",
		"....ooo...",
	],
};
