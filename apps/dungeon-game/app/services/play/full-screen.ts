/**
 * How the game gets the whole screen. Most browsers give it to a page that asks. Safari on an iPhone
 * gives it to no page, and there the way is to add the game to the home screen and open it as an app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { wrap } from "@sdxc/result";

/** What the options offer: to switch it here, to install the game, or nothing. */
export type FullScreenWay = "switch" | "install" | null;

/** What decides the way on a device. */
export interface FullScreenDevice {
	/** Whether the browser gives the screen to a page. */
	allows: boolean;
	/** Whether the game was opened from the home screen, where it already has no bars around it. */
	installed: boolean;
	/** Whether a finger is its only pointer. */
	touch: boolean;
}

/** The way a device has. The home screen is only worth explaining on a phone or a tablet. */
export function wayOf({ allows, installed, touch }: FullScreenDevice): FullScreenWay {
	if (installed) return null;
	if (allows) return "switch";
	return touch ? "install" : null;
}

/** The way the device in use has. */
export function fullScreenWay(): FullScreenWay {
	return wayOf({
		allows: document.fullscreenEnabled === true,
		installed:
			!isFullScreen() &&
			matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches,
		touch: matchMedia("(hover: none) and (pointer: coarse)").matches,
	});
}

/** Whether the page has the whole screen because it asked for it. */
export function isFullScreen(): boolean {
	return (document.fullscreenElement ?? null) !== null;
}

/** The keyboard as Chrome and Edge give it to a page with the whole screen. */
interface LockableKeyboard {
	lock(keys: ReadonlyArray<string>): Promise<void>;
}

/** Asks for Escape, which then leaves the whole screen only when held. Safari has no way to ask. */
async function keepEscape(): Promise<void> {
	let { keyboard } = navigator as Navigator & { keyboard?: LockableKeyboard };
	await keyboard?.lock?.(["Escape"]);
}

/**
 * Takes the whole screen or gives it back. A browser rejects it unless a key, a click or a touch asked,
 * which a button of a gamepad does not count as in all of them.
 */
export async function switchFullScreen(): Promise<void> {
	if (isFullScreen()) {
		await document.exitFullscreen();
		return;
	}
	await document.documentElement.requestFullscreen({ navigationUI: "hide" });
	await wrap(keepEscape);
}

/**
 * Puts the open dialogs back over the page, with the focus where it was. Safari draws a page that takes
 * the whole screen over the dialogs opened before it, where nothing can reach them.
 */
export function raiseDialogs(): void {
	let current = document.activeElement;
	for (let dialog of document.querySelectorAll<HTMLDialogElement>("dialog:modal")) {
		dialog.close();
		dialog.showModal();
	}
	if (current instanceof HTMLElement) current.focus({ preventScroll: true });
}
