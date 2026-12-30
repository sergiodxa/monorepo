/**
 * When a companion speaks during a trip: which moments call for a few words, how often, and who says them.
 * It never stops the game, and what each one says is up to the texts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { PersonId, Vector } from "../types";
import type { StyleId } from "../world/types";

import { isGuildmate } from "../guildmates/cast";

import type { TrustStep } from "./state";

import { VOICE } from "./balance";
import { trustOf } from "./state";

/** The moments somebody may speak in; from `dark` to `arriving`, only of a neighbor being taken to a floor, the next two of the one who went before, and the last three of an adventurer met below. */
export const MOMENTS = [
	"joined",
	"style",
	"boss",
	"team-blow",
	"hero-hurt",
	"worn-armor",
	"worn-weapon",
	"last-potion",
	"kneeling",
	"helped",
	"leaving",
	"dark",
	"foe-near",
	"hurt",
	"arriving",
	"camp",
	"door",
	"call",
	"thanks",
	"rescued",
] as const;

/** One of those moments. */
export type SpokenMoment = (typeof MOMENTS)[number];

/** The moments that cannot wait for the last words to be long gone. */
const URGENT: ReadonlySet<SpokenMoment> = new Set<SpokenMoment>([
	"kneeling",
	"helped",
	"leaving",
	"arriving",
	"door",
	"call",
	"thanks",
	"rescued",
]);

/** What a companion is saying, over their head until it ends. */
export interface Voice {
	who: PersonId;
	moment: SpokenMoment;
	trust: TrustStep;
	/** The number of these words in the trip, from 0, for whoever has more than one line for a moment. */
	turn: number;
	/** The style of the floor, when the moment is the first floor of one. */
	style?: StyleId;
	/** Where they were said, for whoever has already gone. */
	at: Vector;
	/** Seconds since they began, and how long they last. */
	time: number;
	lasts: number;
}

/** What is said on a trip: the words over somebody's head, how many there were, and the seconds since the last. */
export interface Voices {
	now: Voice | null;
	said: number;
	quiet: number;
	/** The styles of floor somebody already spoke of, the team blows so far, and whether the last wound was told. */
	styles: Set<StyleId>;
	blows: number;
	isHurtTold: boolean;
}

/** A trip nobody has said anything in. */
export function noVoices(): Voices {
	return {
		now: null,
		said: 0,
		quiet: Infinity,
		styles: new Set(),
		blows: 0,
		isHurtTold: false,
	};
}

/**
 * Has a companion say something, unless somebody spoke a moment ago. What cannot wait takes the place of
 * any other words, so there are never two at once. Answers whether they did.
 */
export function speak(
	game: Game,
	who: PersonId,
	moment: SpokenMoment,
	{ style }: { style?: StyleId } = {},
): boolean {
	let { voices } = game;
	if (!URGENT.has(moment) && voices.quiet < VOICE.every) return false;
	let speaker = game.allies.find(({ mate }) => mate?.who === who);
	if (speaker !== undefined && !hasWords(speaker, moment)) return false;
	let { x, y } = speaker ?? game.hero;
	voices.now = {
		who,
		moment,
		trust: trustOf(game.progress, who),
		turn: voices.said++,
		...(style === undefined ? {} : { style }),
		at: { x, y },
		time: 0,
		lasts: VOICE.lasts,
	};
	voices.quiet = 0;
	game.emit("companion-spoke", game.hero, { who, moment });
	return true;
}

/** The only moments with words for whoever was met below, who is on no trip with the character. */
const MET: ReadonlySet<SpokenMoment> = new Set<SpokenMoment>([
	"call",
	"thanks",
	"rescued",
	"foe-near",
	"hurt",
	"kneeling",
	"helped",
]);

/** Whether somebody beside the character has words for a moment: whoever was met below speaks only of themselves. */
function hasWords({ kind, mate }: Game["allies"][number], moment: SpokenMoment): boolean {
	let isMet = kind === "companion" && mate.met !== undefined;
	let isRescued = kind === "escorted" && isGuildmate(mate.who);
	return MET.has(moment) || !(isMet || isRescued);
}

/**
 * Has one of the ones who are up say something, each in turn; of a team blow, only whoever fights. Answers
 * whether one did.
 */
export function speakUp(
	game: Game,
	moment: SpokenMoment,
	about: { style?: StyleId } = {},
): boolean {
	let up = game.allies.flatMap((ally) => {
		let { action, kind, mate } = ally;
		let isOut = action.kind === "kneel" || (kind === "escorted" && moment === "team-blow");
		return mate === null || isOut || !hasWords(ally, moment) ? [] : [mate.who];
	});
	let who = up[game.voices.said % Math.max(1, up.length)];
	return who !== undefined && speak(game, who, moment, about);
}

/** Runs the words of the companions for a step. */
export function stepVoices({ voices }: Game, seconds: number): void {
	voices.quiet += seconds;
	if (voices.now === null) return;
	voices.now.time += seconds;
	if (voices.now.time >= voices.now.lasts) voices.now = null;
}
