/**
 * Everything the game hears from the window: the keys, the first press that lets it sound, and the
 * player going to another window, which stops the game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Play } from "./play";

import { frontMenu, steerMenuWithKey } from "./focus";
import { isFullScreen, raiseDialogs } from "./full-screen";

/**
 * Whether a key writes in a field, as the keyboard on the screen of a phone does. The device stays the
 * same then, so the rows keep their size and the next touch finds its button where it was.
 */
function isWriting({ target }: KeyboardEvent): boolean {
	return target instanceof HTMLInputElement && target.type === "text";
}

/**
 * Gives the game its keys, leaving the browser's shortcuts and the open menu alone. Enter presses once
 * each time it goes down, so holding it stops at the screen it opened.
 */
function onKeyDown(event: KeyboardEvent, play: Play): void {
	let { input, screens } = play;
	if (event.metaKey || event.ctrlKey || event.altKey) return;
	let dialog = frontMenu();
	if (dialog !== null) {
		if (!isWriting(event)) play.useDevice("keyboard");
		let isBack = screens.isWayBack(dialog, event.code);
		let isHeld = event.repeat && event.key === "Enter";
		let isUsed = !isWriting(event) && screens.holdByKey(dialog, event.code, event.repeat);
		if (isHeld || isBack || isUsed || steerMenuWithKey(dialog, event.code)) event.preventDefault();
		if (isBack && !event.repeat) screens.goBack(dialog);
		return;
	}
	if (screens.openByKey(event.code, event.repeat)) event.preventDefault();
	else if (event.repeat || input.press(event.code)) event.preventDefault();
}

/** Listens for as long as the page has the game. */
export function listen(play: Play, signal: AbortSignal): void {
	let { input, screens, sounds } = play;
	let unlock = () => sounds.unlock(signal);
	for (let press of [
		"pointerdown",
		"pointerup",
		"touchend",
		"click",
		"gamepadconnected",
	] as const) {
		window.addEventListener(press, unlock, { signal });
	}
	window.addEventListener(
		"pointerdown",
		({ pointerType }) => {
			if (pointerType === "touch") play.useDevice("touch");
		},
		{ signal },
	);
	window.addEventListener(
		"keydown",
		(event) => {
			unlock();
			onKeyDown(event, play);
		},
		{ signal },
	);
	window.addEventListener("keyup", (event) => input.release(event.code), { signal });
	let rest = () => {
		input.clear();
		screens.pause();
	};
	window.addEventListener("blur", rest, { signal });
	window.addEventListener("pagehide", rest, { signal });
	document.addEventListener(
		"visibilitychange",
		() => {
			sounds.rest(document.hidden);
			if (document.hidden) rest();
		},
		{ signal },
	);
	document.addEventListener(
		"fullscreenchange",
		() => {
			play.isRefused = false;
			if (isFullScreen()) raiseDialogs();
			else screens.pause();
			void play.update();
		},
		{ signal },
	);
}
