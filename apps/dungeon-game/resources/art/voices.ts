/**
 * The frame of each voice of the game, so who speaks is known before reading: each one has an outline of
 * its own, which tells them apart without its color. The rows and columns in the middle stretch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GAME_FRAME } from "./voices/game-frame";
import { GLOW_FRAME } from "./voices/glow-frame";
import { GOD_CREST } from "./voices/god-crest";
import { GOD_FRAME } from "./voices/god-frame";
import { GUILD_CREST } from "./voices/guild-crest";
import { GUILD_FRAME } from "./voices/guild-frame";
import { PERSON_CREST } from "./voices/person-crest";
import { PERSON_FRAME } from "./voices/person-frame";

/** Whoever the game has words from: a god, the glow, a person, the Guild, and the game itself. */
export const VOICES = ["god", "glow", "person", "guild", "game"] as const;

/** One of the voices. */
export type Voice = (typeof VOICES)[number];

/** What stands on one edge of a frame. */
export interface Crest {
	bitmap: Bitmap<any, any>;
	edge: "top" | "bottom";
	/** How far from the left it is in pixels of the game, or null in the middle. */
	from: number | null;
	/** How far past the frame it reaches, in pixels of the game. */
	out: number;
}

/** The drawing of a frame. */
export interface VoiceFrame {
	bitmap: Bitmap<any, any>;
	/** How many pixels of each side are the frame, which keep their size. */
	edge: number;
	crest: Crest | null;
}

/** The frame of each voice. */
export const VOICE_FRAMES: Readonly<Record<Voice, VoiceFrame>> = {
	god: {
		bitmap: GOD_FRAME,
		edge: 8,
		crest: {
			edge: "top",
			from: null,
			out: 3,
			bitmap: GOD_CREST,
		},
	},
	glow: {
		bitmap: GLOW_FRAME,
		edge: 8,
		crest: null,
	},
	person: {
		bitmap: PERSON_FRAME,
		edge: 8,
		crest: {
			edge: "bottom",
			from: 18,
			out: 5,
			bitmap: PERSON_CREST,
		},
	},
	guild: {
		bitmap: GUILD_FRAME,
		edge: 8,
		crest: {
			edge: "bottom",
			from: null,
			out: 7,
			bitmap: GUILD_CREST,
		},
	},
	game: {
		bitmap: GAME_FRAME,
		edge: 2,
		crest: null,
	},
};
