/**
 * The connected displays, the pointer's position and screenshots. Every coordinate is in
 * points with the origin at the top-left corner of the primary display (the one with the
 * menu bar) and y growing downward, so it matches `screenX`/`screenY` on the web.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import { base64ToBuffer } from "../base64.js";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A point in the shared screen space, which every module that places things on screen speaks. */
export interface Point {
	x: number;
	y: number;
}

/** A rectangle in the shared screen space, such as a display's frame or a window's bounds. */
export interface Rect extends Point {
	width: number;
	height: number;
}

/** One connected display. */
export interface Display {
	/** The display's UUID, the same across reconnects and restarts, so it is safe to store. */
	id: string;
	name: string;
	frame: Rect;
	/** The frame without the menu bar and the Dock, where windows go. */
	visibleFrame: Rect;
	/** Pixels per point: 2 on a Retina display. */
	scale: number;
	/** Whether it holds the menu bar; its top-left corner is the origin of every coordinate. */
	primary: boolean;
	/** Whether it holds the window receiving keystrokes, where new windows usually belong. */
	main: boolean;
	/** Whether it is built into the Mac, such as a MacBook's panel. */
	internal: boolean;
	/** The highest refresh rate the display runs at, in hertz. */
	refreshRate: number;
}

/** What `capture()` photographs. */
export interface CaptureOptions {
	/** The display's `id`; defaults to the display under `rect`, or else the main display. */
	display?: string;
	/** The area to keep, in screen space, clipped to the display; defaults to the whole display. */
	rect?: Rect;
	/** Aborting it stops the capture and fails the call with `aborted`. */
	signal?: AbortSignal;
}

/** Every connected display, the primary one first. A change emits a `screen` event with the new list. */
export async function displays(): Promise<Result<Display[], NativeError>> {
	return call<Display[]>("screen", "displays");
}

/** Where the pointer is now. */
export async function cursor(): Promise<Result<Point, NativeError>> {
	return call<Point>("screen", "cursor");
}

/**
 * The display under `point`, or `null` when the point falls between or outside displays.
 * Give it a window's bounds to learn which display the window's corner sits on.
 *
 * @example let display = await screen.displayAt((await screen.cursor()).data);
 */
export async function displayAt(point: Point): Promise<Result<Display | null, NativeError>> {
	return call<Display | null>("screen", "displayAt", { x: point.x, y: point.y });
}

/**
 * A PNG of a display, or of part of it, at the display's full pixel density. Needs the Screen
 * Recording permission: without it the call fails with `denied`, so ask through
 * `permissions.request("screenRecording")` first. An unknown display fails with `not-found`,
 * a `rect` off the display with `invalid`.
 *
 * @example let png = await screen.capture({ rect: { x: 0, y: 0, width: 400, height: 300 } });
 */
export async function capture(
	options: CaptureOptions = {},
): Promise<Result<Uint8Array<ArrayBuffer>, NativeError>> {
	let { signal, ...args } = options;
	let png = await call<string>("screen", "capture", { ...args }, { signal });
	if (isFailure(png)) return png;
	return success(new Uint8Array(base64ToBuffer(png.data)));
}
