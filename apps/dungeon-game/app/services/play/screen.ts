/**
 * What a screen of the game is: a dialog over the play, with the button that opens it, what its own
 * buttons do and what leaving it means. The page knows screens only through this, so a new one is a
 * file of its own and a line in the list of screens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import type { Hand } from "~/app/services/game/types";

import type { Play } from "./play";
import type { TouchTarget } from "./touch";

/** The first screen, which waits with the playthrough behind it. */
export const TITLE_ID = "title-screen";

/** The dialog of the bestiary. */
export const BESTIARY_ID = "bestiary";

/** The screen that stops the game, which also opens when the player goes to another window. */
export const PAUSE_ID = "pause-menu";

/** The choice of a god. */
export const STYLES_ID = "fighting-styles";

/** The window that tells a new character what their first day is made of. */
export const ARRIVAL_ID = "arrival-window";

/** The feat a god asks for on a new level, which a cheat opens by itself. */
export const FEAT_ID = "feat-window";

/** The choice of the skill of a new level, which a cheat also opens. */
export const SKILL_ID = "skill-window";

/** What the component of a screen receives. It renders the dialog with that id, or nothing. */
export interface ScreenProps {
	id: string;
	/** The game in progress. The component renders again after each change of it. */
	play: Play;
}

/** What opens a screen while playing, and closes it again, on each device. */
export interface ScreenButton {
	/** The keys, by their place on the keyboard. */
	keys: ReadonlyArray<string>;
	/** The button of the gamepad, by its number in the standard layout. */
	pad: number;
	/** What a finger presses. */
	touch: TouchTarget;
}

/** What the pointer of a menu can be on. */
export type Control = HTMLButtonElement | HTMLInputElement;

/** A screen of the game. */
export interface Screen {
	/** The id of its dialog. */
	id: string;
	View: (handle: Handle<ScreenProps>) => () => RemixNode;
	button?: ScreenButton;
	/** Whether its button does something now; without this it always does. */
	canOpen?(play: Play): boolean;
	/** Whether the rules are waiting for it, which opens it by itself. */
	isCalled?(play: Play): boolean;
	/** Gets it ready, right before it is on the page. */
	opened?(play: Play): void;
	/** Goes back to what was before inside it, answering false when only leaving it is left. */
	stepBack?(play: Play): boolean;
	/** Answers the player going back from it, once its dialog is closed. */
	left?(play: Play): void;
	/** What each `intent` of its buttons does, the ones of its questions included. No two screens share one. */
	intents?: Readonly<Record<string, (play: Play, button: HTMLButtonElement) => void>>;
	/** Takes the offer with an id, which on a touch screen has been read first. */
	offer?(play: Play, id: string): void;
	/** Takes the offer under the pointer with the button of a hand, which holds it there at once. */
	hold?(play: Play, id: string, hand: Hand): void;
	/** Answers the pointer moving to one of its controls. */
	point?(play: Play, control: Control): void;
	/** Answers a change of one of its fields. */
	change?(play: Play, field: HTMLInputElement): void;
	/** Whether there is nothing behind it to go back to. */
	isFirst?: boolean;
	/** Whether the game is paused in it: the music goes down, and the pause of the gamepad leaves it. */
	isPause?: boolean;
	/** Whether the music goes back to its real level in it, to set it by ear. */
	isLoud?: boolean;
}
