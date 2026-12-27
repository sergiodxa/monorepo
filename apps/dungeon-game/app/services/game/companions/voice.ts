/**
 * When a companion speaks during a trip: which moments call for a few words, how often, and who says them.
 * It never stops the game, and what each one says is up to the texts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { GuildmateId } from "../guildmates/cast";
import type { StyleId } from "../world/types";

import type { TrustStep } from "./state";

import { VOICE } from "./balance";
import { trustOf } from "./state";

/** The moments a companion may speak in. */
export const MOMENTS = [
	"joined",
	"style",
	"boss",
	"team-blow",
	"hero-hurt",
	"kneeling",
	"helped",
	"leaving",
] as const;

/** One of those moments. */
export type SpokenMoment = (typeof MOMENTS)[number];

/** The moments that cannot wait for the last words to be long gone. */
const URGENT: ReadonlySet<SpokenMoment> = new Set<SpokenMoment>(["kneeling", "helped", "leaving"]);

/** What a companion is saying, over their head until it ends. */
export interface Voice {
	who: GuildmateId;
	moment: SpokenMoment;
	trust: TrustStep;
	/** The number of these words in the trip, from 0, for whoever has more than one line for a moment. */
	turn: number;
	/** The style of the floor, when the moment is the first floor of one. */
	style?: StyleId;
	/** Seconds since they began, and how long they last. */
	time: number;
	lasts: number;
}

/** What is said on a trip: the words over somebody's head, how many there were, and the seconds since the last. */
export interface Voices {
	now: Voice | null;
	said: number;
	quiet: number;
}

/** A trip nobody has said anything in. */
export function noVoices(): Voices {
	return { now: null, said: 0, quiet: Infinity };
}

/**
 * Has a companion say something, unless somebody spoke a moment ago. What cannot wait takes the place of
 * any other words, so there are never two at once. Answers whether they did.
 */
export function speak(
	game: Game,
	who: GuildmateId,
	moment: SpokenMoment,
	{ style }: { style?: StyleId } = {},
): boolean {
	let { voices } = game;
	if (!URGENT.has(moment) && voices.quiet < VOICE.every) return false;
	voices.now = {
		who,
		moment,
		trust: trustOf(game.progress, who),
		turn: voices.said++,
		...(style === undefined ? {} : { style }),
		time: 0,
		lasts: VOICE.lasts,
	};
	voices.quiet = 0;
	game.emit("companion-spoke", game.hero, { who, moment });
	return true;
}

/** Runs the words of the companions for a step. */
export function stepVoices({ voices }: Game, seconds: number): void {
	voices.quiet += seconds;
	if (voices.now === null) return;
	voices.now.time += seconds;
	if (voices.now.time >= voices.now.lasts) voices.now = null;
}
