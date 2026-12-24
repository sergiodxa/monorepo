/**
 * Opens and closes the screens of the game, and takes each button, key and touch to the screen that
 * answers it. The dialogs keep their own state, so what is open is always read from the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Play } from "./play";
import type { Screen } from "./screen";

import { frontMenu, steerMenu } from "./focus";
import { isMenuKey, PAD } from "./input";
import { PAUSE_ID } from "./screen";

/** One of the dialogs, once it is on the page. */
function dialogOf(id: string): HTMLDialogElement | null {
	return document.querySelector<HTMLDialogElement>(`#${id}`);
}

/** The screens of one page. */
export class Screens {
	#play: Play;
	#all: ReadonlyArray<Screen>;
	/** The screen on its way to the page, which the rules may still be calling for. */
	#coming: string | null = null;

	/** Runs a list of screens, in the order they can cover each other. */
	constructor(play: Play, all: ReadonlyArray<Screen>) {
		this.#play = play;
		this.#all = all;
	}

	/** Whether a screen, or one of its questions, is on the page. */
	isOpen(id: string): boolean {
		return dialogOf(id)?.open === true;
	}

	/** Whether the game is paused as far as the music goes. */
	get isPaused(): boolean {
		let front = this.#of(frontMenu());
		return (
			front?.isLoud !== true && this.#all.some(({ id, isPause }) => isPause && this.isOpen(id))
		);
	}

	/** Opens a dialog that is already on the page. */
	show(id: string): void {
		let dialog = dialogOf(id);
		if (dialog?.open === false) dialog.showModal();
	}

	/** Closes a dialog without going back from it. */
	close(id: string): void {
		dialogOf(id)?.close();
	}

	/** Opens a screen, letting go of every button the game had. */
	async open(id: string): Promise<void> {
		let screen = this.#all.find((one) => one.id === id);
		if (screen === undefined || this.#coming === id) return;
		this.#coming = id;
		this.#play.input.clear();
		screen.opened?.(this.#play);
		await this.#play.update();
		this.#coming = null;
		if (screen.isCalled?.(this.#play) !== false) this.show(id);
	}

	/** Stops the game with the pause, unless something is already in front of it. */
	pause(): void {
		this.#request(this.#all.find(({ id }) => id === PAUSE_ID));
	}

	/** Opens the screens whose button was just pressed on the gamepad or under a finger. */
	openPressed(pressed: ReadonlySet<number>): void {
		for (let screen of this.#all) {
			let { button } = screen;
			if (button === undefined) continue;
			if (pressed.has(button.pad) || this.#play.input.touch.take(button.touch))
				this.#request(screen);
		}
	}

	/** Opens the screen of a key, answering whether it is the key of one. */
	openByKey(code: string, isHeld: boolean): boolean {
		let screen = this.#all.find(({ button }) => button?.keys.includes(code));
		if (screen !== undefined && !isHeld) this.#request(screen);
		return screen !== undefined;
	}

	/** Opens the screen the rules are waiting for. */
	openCalled(): void {
		let called = this.#all.find((screen) => screen.isCalled?.(this.#play));
		if (called !== undefined) void this.open(called.id);
	}

	/** Goes one screen back; the first one has nothing behind it. */
	goBack(dialog: HTMLDialogElement): void {
		let screen = this.#of(dialog);
		if (screen?.isFirst === true) return;
		dialog.close();
		screen?.left?.(this.#play);
	}

	/** Whether a key goes back from a dialog: the ones of every menu, and the one that opened it. */
	isWayBack(dialog: HTMLDialogElement, code: string): boolean {
		return isMenuKey(code) || this.#of(dialog)?.button?.keys.includes(code) === true;
	}

	/** Moves around the dialog in front with the gamepad. */
	steer(dialog: HTMLDialogElement, moves: ReadonlySet<number>): void {
		let screen = this.#of(dialog);
		let isStart = moves.has(PAD.options);
		let isOwn = screen?.button !== undefined && moves.has(screen.button.pad);
		let isBack = moves.has(PAD.circle) || isOwn || (isStart && screen?.isPause === true);
		if (isBack) this.goBack(dialog);
		else if (isStart && screen?.isFirst === true) steerMenu(dialog, new Set([PAD.cross]));
		else steerMenu(dialog, moves);
	}

	/** Does what a button says. One no screen knows only goes back from the dialog it is in. */
	answer(button: HTMLButtonElement): void {
		let intent = button.value;
		let action = this.#all.find(({ intents }) => intents?.[intent] !== undefined)?.intents?.[
			intent
		];
		let dialog = button.closest("dialog");
		if (action !== undefined) action(this.#play, button);
		else if (dialog !== null) this.goBack(dialog);
	}

	/** Takes an offer of the screen it is on. */
	offer(id: string, dialog: HTMLDialogElement | null): void {
		this.#of(dialog)?.offer?.(this.#play, id);
	}

	/** Passes on a change of a field to the screen it is on. */
	change(field: HTMLInputElement): void {
		this.#of(field.closest("dialog"))?.change?.(this.#play, field);
	}

	/** Opens a screen because the player asked, unless there is one in front or nothing to play yet. */
	#request(screen: Screen | undefined): void {
		if (screen === undefined || this.#play.status !== "playing" || frontMenu() !== null) return;
		if (screen.canOpen?.(this.#play) !== false) void this.open(screen.id);
	}

	/** The screen of a dialog; a question has none of its own. */
	#of(dialog: HTMLDialogElement | null): Screen | undefined {
		return this.#all.find(({ id }) => id === dialog?.id);
	}
}
