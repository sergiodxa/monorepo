/**
 * How the memory of the dungeon is validated when a saved playthrough is read. The shape of an item
 * belongs to the rest of the save, which passes its own schema for the one a grave holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Equipment } from "../types";

import { GUARDS } from "../foes/bosses";
import { LORDS } from "../lords/kinds";
import { GODS } from "../types";

import type { Grave, WorldProgress } from "./types";

import { FIRST_GODS, oldWorld } from "./memory";
import { FRAGMENTS, TRUTHS } from "./types";

/** A grave, with an item in the shape the rest of the save gives it. */
export function graveSchema(item: s.Schema<unknown, Equipment>): s.Schema<unknown, Grave> {
	return s.object({
		seed: s.number(),
		run: s.string(),
		floor: s.number(),
		room: s.number(),
		x: s.number(),
		y: s.number(),
		god: s.nullable(s.enum_(GODS)),
		day: s.number(),
		item: s.nullable(item),
	});
}

/** How far the story has been heard. */
const STORY = s.object({
	fragments: s.array(s.enum_(FRAGMENTS)),
	truths: s.array(s.enum_(TRUTHS)),
	guardian: s.enum_(["unmet", "met", "home"] as const),
	opened: s.nullable(s.number()),
	visits: s.number(),
});

/**
 * The memory of the dungeon in a save. A save from before it existed reads as one that still has to be
 * settled with its deepest floor.
 */
export function worldSchema(item: s.Schema<unknown, Equipment>): s.Schema<unknown, WorldProgress> {
	return s.defaulted(
		s.object({
			charted: s.nullable(s.number()),
			squared: s.defaulted(s.nullable(s.number()), null),
			hung: s.defaulted(s.nullable(s.number()), null),
			branched: s.defaulted(s.nullable(s.number()), null),
			run: s.string(),
			hardcore: s.boolean(),
			over: s.boolean(),
			gods: s.defaulted(s.number(), FIRST_GODS),
			maps: s.defaulted(s.array(s.object({ floor: s.number(), rooms: s.array(s.number()) })), []),
			cities: s.array(s.number()),
			blessing: s.nullable(s.object({ god: s.enum_(GODS) })),
			bosses: s.array(s.object({ floor: s.number(), day: s.number() })),
			trophies: s.defaulted(s.array(s.enum_(GUARDS)), []),
			lords: s.defaulted(
				s.array(s.object({ lord: s.enum_(LORDS), floor: s.number(), day: s.number() })),
				[],
			),
			tiamat: s.defaulted(s.nullable(s.object({ day: s.number(), times: s.number() })), null),
			grave: s.nullable(graveSchema(item)),
			story: STORY,
		}),
		oldWorld,
	);
}
