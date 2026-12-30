/**
 * How the game takes a page: the size of its pixels on each screen, the parts of the screen a phone
 * keeps for itself, and the gestures of a browser that would move or zoom a game under two thumbs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

/** The space a notch, rounded corners or the home bar take from each side of the screen. */
export const SAFE = {
	top: "env(safe-area-inset-top, 0px)",
	right: "env(safe-area-inset-right, 0px)",
	bottom: "env(safe-area-inset-bottom, 0px)",
	left: "env(safe-area-inset-left, 0px)",
} as const;

/** The widest page that counts as a phone held upright, where the menus go in one column. */
const NARROW_WIDTH = 500;

/** The styles of a page that narrow. */
export const NARROW = `@media (width < ${NARROW_WIDTH}px)`;

/** What makes a page upright: a narrow one, or a tablet taller than it is wide. */
const IS_UPRIGHT = `(width < ${NARROW_WIDTH}px) or (orientation: portrait)`;

/** The styles of an upright page, where a full screen puts its picture over its choices. */
export const UPRIGHT = `@media ${IS_UPRIGHT}`;

/** Whether the page is upright now, for what is laid out by code. */
export function isUpright(): boolean {
	return matchMedia(IS_UPRIGHT).matches;
}

/** The tallest page that counts as a phone held sideways, which has more room beside than below. */
const SHORT_HEIGHT = 480;

/** The styles of a page that short, where a tall menu goes in columns. */
export const SIDEWAYS = `@media (width >= ${NARROW_WIDTH}px) and (height < ${SHORT_HEIGHT}px)`;

/** The room the menus are laid out for, in pixels of the game. A finger scrolls what is taller. */
const ROOMS = {
	wide: { width: 320, height: 240 },
	finger: { width: 320, height: 200 },
	narrow: { width: 232, height: 300 },
} as const;

/** The largest a pixel of the menus gets under a finger, which keeps room for tall rows. */
const LARGEST = 2.5;

/** The least height of a row and of a color for a finger, in CSS pixels. A color answers a bit around it. */
const FINGER = { row: 44, swatch: 41 } as const;

/** How large a pixel of the menus is, in CSS pixels: always whole pixels of the device, so it is sharp. */
export function pixelOf(
	box: { width: number; height: number },
	density: number,
	isTouch: boolean,
): number {
	let room = iife(() => {
		if (box.width < NARROW_WIDTH) return ROOMS.narrow;
		return isTouch ? ROOMS.finger : ROOMS.wide;
	});
	let fits = Math.min(box.width / room.width, box.height / room.height);
	let most = isTouch ? Math.min(LARGEST, fits) : fits;
	return Math.max(1, Math.floor(most * density)) / density;
}

/**
 * The density that makes the largest room of a size fill a small screen exactly. A phone has pixels too
 * small to see one of them out of step, while rounding down would cost it up to half of the picture.
 */
export function densityFor(
	box: { width: number; height: number },
	room: { width: number; height: number },
	density: number,
): number {
	let fits = Math.min(box.width / room.width, box.height / room.height);
	if (fits <= 0) return density;
	return Math.max(1, Math.round(fits * density)) / fits;
}

/** The room a menu has in the window, in its pixels, less what its rows grow for a finger. */
export function menuSpace(isTouch: boolean): { width: number; height: number } {
	let { devicePixelRatio, innerHeight, innerWidth } = window;
	let pixel = pixelOf({ width: innerWidth, height: innerHeight }, devicePixelRatio, isTouch);
	return {
		width: Math.floor(innerWidth / pixel),
		height: Math.floor((innerHeight - (isTouch ? FINGER.row : 0)) / pixel),
	};
}

/** How much larger what is read while playing gets for whoever asks for it, to the nearest whole pixel of the device. */
const LARGER = 1.4;

/**
 * Sets the size of the menus' pixels on an element, with rows as tall as a finger needs, and the size of the
 * pixels of what is read while playing, which can be larger.
 */
export function fitPage(box: HTMLElement, isTouch: boolean, isLarge = false): void {
	let size = { width: box.clientWidth, height: box.clientHeight };
	let { style } = box;
	let density = window.devicePixelRatio;
	let pixel = pixelOf(size, density, isTouch);
	let words = isLarge ? Math.max(Math.round(pixel * density * LARGER) / density, pixel) : pixel;
	style.setProperty("--pixel", `${pixel}px`);
	style.setProperty("--words", `${words}px`);
	style.setProperty("--finger", `${isTouch ? FINGER.row : 0}px`);
	style.setProperty("--swatch", `${isTouch ? FINGER.swatch : 0}px`);
}

/** A length in pixels of the game that gives way on a page too narrow for it, frame included. */
export function atMost(count: number): string {
	let page = `100vw - ${SAFE.left} - ${SAFE.right} - var(--pixel) * 26`;
	return `min(var(--pixel) * ${count}, ${page})`;
}

/**
 * Holds the page still under the fingers: it stays the size of the window, and a pinch or a pull past
 * its end does nothing. The lists of the menus still scroll.
 */
export function holdStill(signal: AbortSignal): void {
	let { style } = document.documentElement;
	style.setProperty("overflow", "hidden");
	style.setProperty("overscroll-behavior", "none");
	style.setProperty("-webkit-text-size-adjust", "100%");
	for (let gesture of ["gesturestart", "gesturechange", "dblclick"]) {
		document.addEventListener(gesture, (event) => event.preventDefault(), {
			signal,
			passive: false,
		});
	}
}

/**
 * Loads the page again from the server, code included. It follows a link marked for the browser itself,
 * since the runtime answers every other way of reloading by only swapping the document's content.
 */
export function loadAgain(): void {
	let link = document.createElement("a");
	link.href = location.href;
	link.setAttribute("data-rmx-document", "");
	link.click();
}
