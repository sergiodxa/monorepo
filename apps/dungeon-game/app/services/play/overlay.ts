/**
 * What the page shows over the game at this moment: the prompt, what somebody says, the lesson, and
 * where each fits on the screen. It is compared on every frame, so the page renders only on a change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Goal } from "~/app/services/game/beginning";
import type { Speech } from "~/app/services/game/types";

import type { Corner } from "./clearing";
import type { Device } from "./input";
import type { Lesson } from "./lessons";
import type { Play } from "./play";
import type { Use } from "./touch-view";

import { clearCorner } from "./clearing";
import { frontMenu } from "./focus";
import { missionNow } from "./growth-words";
import { THUMBS } from "./hud-layout";
import { promptText, wearText } from "./prompts";
import { canShake } from "./rumble";
import { isUpright, panelHeight } from "./touch";
import { useOf } from "./touch-view";

/**
 * How far down the window the character can stand and still have a speech open at the bottom. The
 * speech takes up to 28% of the page there, and whoever talks may stand a little lower.
 */
const LOWEST_FEET = 0.62;

/** One moment of the page. */
export interface Moment {
	prompt: string | null;
	/** The offer to put on at once what was just picked up. */
	wear: string | null;
	/** What is left of the mission, while the character is in the middle of it. */
	mission: string | null;
	speech: Speech | null;
	/** Whether the speech shows at the top, settled as it opens so it stays put until it closes. */
	raised: boolean;
	device: Device;
	/** What a new character has to do next, while nobody talks and no screen is open. */
	errand: Goal | null;
	/** The control being taught. */
	lesson: Lesson | null;
	/** The corner for the line at the bottom; null while something moves through both. */
	corner: Corner | null;
	silent: boolean;
	/** Whether a gamepad that can shake is connected, which the options ask about. */
	shakes: boolean;
	/** What the roll would do, which the prompt draws on a touch screen. */
	use: Use;
	/** How tall the area of the controls is below the game, in CSS pixels; 0 when there is none. */
	panel: number;
	/** How much the life of a boss takes at the foot of the game, in CSS pixels, which the lines there go over. */
	foot: number;
	/** Whether the controls lie over the lower corners of the game. */
	covered: boolean;
}

/** Whether two moments have the same person saying the same thing, or nobody talking in both. */
export function isSameSpeech(one: Speech | null, other: Speech | null): boolean {
	return (
		one?.person === other?.person &&
		one?.line === other?.line &&
		one?.word === other?.word &&
		one?.telling === other?.telling &&
		one?.request?.id === other?.request?.id &&
		one?.request?.says === other?.request?.says &&
		one?.story?.chapter === other?.story?.chapter &&
		one?.story?.part === other?.story?.part
	);
}

/** Whether two moments look the same. */
function isSame({ speech, ...one }: Moment, other: Moment): boolean {
	let names = Object.keys(one) as (keyof typeof one)[];
	return isSameSpeech(speech, other.speech) && names.every((name) => one[name] === other[name]);
}

/** What is over the game of one page. */
export class Overlay {
	shown: Moment = {
		prompt: null,
		wear: null,
		mission: null,
		speech: null,
		raised: false,
		device: "keyboard",
		errand: null,
		lesson: null,
		corner: "left",
		silent: false,
		shakes: false,
		use: "dodge",
		panel: 0,
		foot: 0,
		covered: false,
	};
	/** The line at the bottom, measured to find it a free corner. */
	strip: HTMLElement | null = null;
	#play: Play;

	/** Follows the game of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Moves on by some seconds, and renders the page again only when something on it changed. */
	refresh(seconds: number): void {
		let { engine, input, notices, settings } = this.#play;
		let { corner, device, lesson: taught } = this.shown;
		if (engine.place !== "floor" || corner !== null) notices.pass(seconds);
		let lesson = this.#lessonNow();
		let isSeen = lesson === taught && corner !== null;
		if ((lesson === null || isSeen) && settings.teacher.pass(lesson, seconds)) {
			settings.keepLessons();
		}
		let next = this.#now(lesson);
		if (next.device !== device) this.#play.useDevice(input.device);
		if (isSame(next, this.shown)) return;
		this.shown = next;
		void this.#play.update();
	}

	/** Everything as it is now. */
	#now(lesson: Lesson | null): Moment {
		let { engine, input, pad, renderer, settings, sounds, status, t } = this.#play;
		let { innerHeight, innerWidth } = window;
		let isTouch = input.device === "touch";
		let upright = isUpright(innerWidth, innerHeight);
		let covered = isTouch && !upright;
		let isLow = covered || (renderer?.depthOf(engine) ?? 0) > LOWEST_FEET;
		let { speech } = engine;
		return {
			prompt: promptText(t, engine),
			wear: wearText(t, engine),
			mission: missionNow(t, engine),
			speech,
			raised: speech !== null && (this.shown.speech === null ? isLow : this.shown.raised),
			device: input.device,
			errand: status === "playing" && speech === null && frontMenu() === null ? engine.goal : null,
			lesson,
			corner: this.#cornerNow(),
			silent: sounds.blocked && !settings.isSilenced,
			shakes: canShake(pad),
			use: useOf(engine),
			panel: isTouch && upright ? panelHeight(innerWidth, innerHeight) : 0,
			foot: Math.ceil(renderer?.footOf(engine) ?? 0),
			covered,
		};
	}

	/** What to teach now, one thing at a time and only while nothing else is being said. */
	#lessonNow(): Lesson | null {
		let { engine, notices, settings, status } = this.#play;
		if (status !== "playing" || frontMenu() !== null) return null;
		if (notices.current !== null || engine.speech !== null) return null;
		return settings.teacher.next(engine, this.#play.input.device);
	}

	/** The corner where the line at the bottom covers nobody, or null while there is none. */
	#cornerNow(): Corner | null {
		let { covered, corner } = this.shown;
		let before = corner ?? "left";
		let { engine, renderer, stage } = this.#play;
		let view = stage.view;
		if (this.strip?.isConnected !== true || renderer === null || view === null) return before;
		let { box, height, unit } = view;
		return clearCorner(
			engine,
			{
				window: { width: box.width / unit, height },
				line: {
					width: (this.strip.offsetWidth + 2) / unit,
					height: (box.bottom - this.strip.getBoundingClientRect().top) / unit,
				},
				margin: {
					left: covered ? THUMBS.left / unit : 0,
					right: covered ? THUMBS.right / unit : 0,
				},
				origin: renderer.originOf(engine),
			},
			before,
		);
	}
}
