/**
 * The connected displays and the pointer's position. Every coordinate is in points with
 * the origin at the top-left corner of the primary display (the one with the menu bar)
 * and y growing downward, so it matches `screenX`/`screenY` on the web.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A rectangle in points, measured from the primary display's top-left corner. */
export interface ScreenRect {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** One connected display. */
export interface Display {
	/** The `CGDirectDisplayID`, stable while the display stays connected. */
	id: number;
	name: string;
	frame: ScreenRect;
	/** The frame without the menu bar and the Dock, where windows go. */
	visibleFrame: ScreenRect;
	/** Pixels per point: 2 on a Retina display. */
	scale: number;
	/** Whether this is the primary display, the one with the menu bar. */
	main: boolean;
	/** The highest refresh rate the display runs at, in hertz. */
	refreshRate: number;
}

/** A point in points, measured from the primary display's top-left corner. */
export interface ScreenPoint {
	x: number;
	y: number;
}

/** Every connected display, the primary one first. A change emits a `screen` event with the new list. */
export async function displays(): Promise<Result<Display[], NativeError>> {
	return call<Display[]>("screen", "displays");
}

/** Where the pointer is now. */
export async function cursor(): Promise<Result<ScreenPoint, NativeError>> {
	return call<ScreenPoint>("screen", "cursor");
}
