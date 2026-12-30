/**
 * How much of the game a place on the page shows, and how large its status is there. A phone held
 * upright looks closer, since a whole room across it leaves everything too small to follow, and any
 * phone gets a larger status.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SCREEN } from "~/app/services/game/floor";
import { DETAIL } from "~/resources/art/sprite";

import type { HudShape } from "./hud-layout";

import { densityFor } from "./page";

/** What the game is played on. A tablet or a computer that also takes fingers is not a phone. */
export interface Device {
	/** The device pixels in each CSS pixel. */
	density: number;
	/** Whether the screen takes fingers, whatever plays now. */
	hasFingers: boolean;
	/** How a phone is held, or null for any other device. */
	phone: "sideways" | "upright" | null;
}

/** What fits in a place, in units of the game, and the CSS pixels things take there. */
export interface Fit {
	width: number;
	height: number;
	/** How many whole units show across, since the last one can be cut. */
	visible: number;
	/** The CSS pixels of each pixel of the drawings. */
	pixel: number;
	hud: {
		shape: HudShape;
		/** The CSS pixels each unit of the status takes. */
		unit: number;
	};
}

/**
 * The CSS pixels a unit takes on a phone held upright. It shows as far to each side of the character as
 * their light reaches, so the dark hides whatever is left out.
 */
const CLOSE = 2;

/** The most CSS pixels a unit of the status takes on a phone. */
const STATUS_UNIT = { sideways: 3, upright: 3.4 } as const;

/** The least units of the status that fit under each other, so it never fills a short screen. */
const SHORTEST = 125;

/** The largest unit up to some CSS pixels whose drawn pixels are whole pixels of the device. */
function sharp(most: number, density: number): number {
	return (Math.max(1, Math.floor((most / DETAIL) * density)) / density) * DETAIL;
}

/**
 * Fills a box with the game. Its pixels are whole device pixels while a whole room fits, and a box
 * smaller than a room shrinks it.
 */
export function fitGame(
	box: { width: number; height: number },
	{ density: real, hasFingers, phone }: Device,
): Fit {
	let room = { width: SCREEN.width * DETAIL, height: SCREEN.height * DETAIL };
	let fits = Math.min(box.width / room.width, box.height / room.height);
	let isClose = phone === "upright" && fits * DETAIL < CLOSE;
	let density = hasFingers && !isClose ? densityFor(box, room, real) : real;
	let most = (isClose ? CLOSE / DETAIL : fits) * density;
	let scale = most < 1 ? Math.max(0.1, most) : Math.floor(most);
	let pixel = scale / density;
	let unit = pixel * DETAIL;
	return {
		width: Math.ceil(box.width / unit),
		height: Math.ceil(box.height / unit),
		visible: Math.floor(box.width / unit + 0.01),
		pixel,
		hud: { shape: phone ?? "wide", unit: phone === null ? unit : statusUnit(box, real, phone) },
	};
}

/**
 * How much smaller everything looks in a place seen from farther away: a third more of it each way shows, and up to a
 * half more on a screen too low for the units Tiamat takes with somebody in front of her.
 */
const FAR = { usual: 0.75, least: 0.65, tall: 320 } as const;

/** How far whole pixels may take what is seen from farther away from the size it asks for. */
const ROUNDS = 0.06;

/**
 * The same box seen from farther away, with the status as it was. Its pixels stay whole pixels of the device when
 * a size close to that one has them.
 */
export function farther(fit: Fit, density: number): Fit {
	let near = fit.pixel * density;
	let share = Math.min(FAR.usual, Math.max(FAR.least, fit.height / FAR.tall));
	let whole = Math.round(near * share);
	let isNear = near >= 3 && Math.abs(whole / near - share) <= ROUNDS;
	let pixel = (isNear ? whole : near * share) / density;
	let grown = fit.pixel / pixel;
	return {
		...fit,
		width: Math.ceil(fit.width * grown),
		height: Math.ceil(fit.height * grown),
		visible: Math.floor(fit.visible * grown),
		pixel,
	};
}

/** The size of the status on a phone. */
function statusUnit(
	{ height }: { height: number },
	density: number,
	phone: "sideways" | "upright",
): number {
	return sharp(Math.min(STATUS_UNIT[phone], height / SHORTEST), density);
}
