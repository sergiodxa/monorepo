/**
 * The saved playthrough: its shape, the version it was written with, and the validation that turns
 * whatever the browser kept back into a playthrough, or into nothing when it cannot be read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, wrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";

import { DAY, REPUTATION } from "./balance";
import { MATERIALS, startingBelt, startingGear } from "./gear";
import { noJobs } from "./jobs";
import { DYES, EYES, HAIR_COLORS, HAIRSTYLES, SKINS } from "./look";
import { GODS } from "./types";

/** The version of the saved shape; one from another version is not read. */
export const SAVE_VERSION = 1;

const SCORES = s.object({
	strength: s.number(),
	endurance: s.number(),
	dexterity: s.number(),
	agility: s.number(),
	magic: s.number(),
});

/** What the character wears, each piece in one of its own materials. */
const GEAR = s.object({
	sword: s.nullable(s.object({ material: s.enum_(MATERIALS.sword), condition: s.number() })),
	armor: s.nullable(s.object({ material: s.enum_(MATERIALS.armor), condition: s.number() })),
	shield: s.nullable(s.object({ material: s.enum_(MATERIALS.shield), condition: s.number() })),
});

/** What the belt holds. */
const BELT = s.object({
	potions: s.number(),
	stones: s.number(),
	selected: s.enum_(["potion", "stone"] as const),
});

/** What each kind of job asks for. */
const GOAL = s.variant("kind", {
	hunt: s.object({
		kind: s.literal("hunt"),
		species: s.enum_(["skeleton", "archer", "bat", "guard"] as const),
		count: s.number(),
	}),
	crystals: s.object({ kind: s.literal("crystals"), count: s.number() }),
	depth: s.object({ kind: s.literal("depth"), floor: s.number() }),
});

/** The Guild's jobs, as the character has them. */
const JOBS = s.object({
	taken: s.nullable(
		s.object({
			id: s.string(),
			goal: GOAL,
			pay: s.number(),
			due: s.number(),
			done: s.number(),
		}),
	),
	closed: s.array(s.string()),
	depth: s.optional(s.number()),
});

/** Everything a playthrough keeps between visits. */
const SAVE = s.object({
	version: s.literal(SAVE_VERSION),
	seed: s.number(),
	look: s.object({
		hair: s.enum_(HAIRSTYLES),
		hairColor: s.enum_(HAIR_COLORS),
		skin: s.enum_(SKINS),
		eyes: s.enum_(EYES),
		cloth: s.enum_(DYES),
		paint: s.nullable(s.enum_(DYES)),
	}),
	progress: s.object({
		god: s.defaulted(s.nullable(s.enum_(GODS)), null),
		reputation: s.defaulted(s.number(), REPUTATION.start),
		jobs: s.defaulted(JOBS, noJobs),
		day: s.number(),
		time: s.defaulted(s.number(), DAY.first),
		attributes: SCORES,
		pending: SCORES,
		crystals: s.number(),
		coins: s.defaulted(s.number(), 0),
		gear: s.defaulted(GEAR, startingGear),
		belt: s.defaulted(BELT, startingBelt),
		bags: s.array(
			s.object({
				floor: s.defaulted(s.number(), 1),
				room: s.number(),
				x: s.number(),
				y: s.number(),
				crystals: s.number(),
			}),
		),
		deepest: s.defaulted(s.number(), 0),
		passages: s.defaulted(s.array(s.number()), () => []),
	}),
});

/** A playthrough as it is saved. */
export type Save = s.InferOutput<typeof SAVE>;

/** Reads a save the browser kept, which a person or another version may have changed. */
export async function readSave(stored: string): Promise<Result<Save, Error>> {
	let parsed = wrap(() => JSON.parse(stored) as Record<string, unknown>);
	if (isFailure(parsed)) return parsed;
	return await validate(parsed.data, SAVE);
}
