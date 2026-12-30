/**
 * What a frame is drawn from, and what every part of it draws with: the canvas, the one where the dark is
 * put together, and the pieces that stand, which are drawn from the furthest up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { PersonId, Room } from "~/app/services/game/types";
import type { Artwork, Wardrobe } from "~/resources/art/artwork";

import { isDen, ROOM, spanOf } from "~/app/services/game/floor";

import type { BossNames } from "../boss-bar";
import type { Effects } from "../effects";
import type { MagicSigns } from "../magic-hud";
import type { Tricks, WarningColor } from "../options";
import type { TitleWriter } from "../rivals";
import type { TraitNames } from "../trait-names";
import type { VerdictNames } from "../verdicts";

/** What a frame is drawn from. */
export interface Scene {
	game: Game;
	artwork: Artwork;
	wardrobe: Wardrobe;
	effects: Effects;
	/** The spells refused a moment ago. */
	signs: MagicSigns;
	/** The name on the door of each place of the town, in the player's language. */
	names: Readonly<Record<string, string>>;
	/** The name over the life of each boss, in the player's language. */
	bosses: BossNames;
	/** Writes a number as the player's language does. */
	write: (count: number) => string;
	/** The name of each trait of a champion, in the player's language. */
	traits: TraitNames;
	/** Writes the title of a foe with a name, in the player's language. */
	titles: TitleWriter;
	/** The word of each verdict of a hit, in the player's language. */
	verdicts: VerdictNames;
	/** What somebody is saying over their head, in the player's language, or null in silence. */
	spoken: { who: PersonId; name: string; text: string } | null;
	/** What the bar of a horde is called, in the player's language. */
	horde: string;
	/** Whether buttons on the screen show the spells, which leaves their slots out of the panel. */
	isTouch: boolean;
	/** The cheats of the look, or null while nobody found them on this device. */
	tricks: Tricks | null;
	/** The color of what warns of a blow. */
	warnings: WarningColor;
	/** Seconds since the page opened, which pace what moves on its own. */
	time: number;
	/** The hour the sky shows, from 0 up to 24. */
	hour: number;
}

/** The canvases every part draws on, and the size of the window in units. */
export interface Brush {
	context: CanvasRenderingContext2D;
	/** Where the light of a frame is put together before it goes over the picture. */
	night: CanvasRenderingContext2D;
	/** `visible` is the width that shows whole, and `pixel` how wide a drawn pixel is on the page. */
	size: { width: number; height: number; visible: number; pixel: number };
	/** Whether heads are giant. */
	isGiant: boolean;
	/** The color the player picked for what warns of a blow; missing for the usual ones. */
	warnings?: WarningColor;
}

/** Something that stands, drawn at its turn: whatever has its foot further down covers it. */
export interface Standing {
	y: number;
	draw: () => void;
}

/** Pixels drawn past every edge of the window, so a shake never shows where the drawing ends. */
export const MARGIN = 8;

/** Whether a room is larger than the screen of the others, as a floor city is, so the view follows. */
export function isWide({ tiles }: Room): boolean {
	return tiles[0]!.length > ROOM.columns || tiles.length > ROOM.rows;
}

/** Whether a room is a whole place, as a floor city or the church is, with nothing but stone around it. */
export function isApart(room: Room): boolean {
	let { across, down } = spanOf(room);
	return isWide(room) && across * down === 1 && !isDen(room);
}
