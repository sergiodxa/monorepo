/**
 * What a playthrough keeps of the animals to ride: the ones that trust the character, and where the next one
 * waits on each floor already walked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { MountId } from "./kinds";

import { MOUNTS } from "./kinds";

/** Where a scared animal waits. */
export interface WaitingMount {
	kind: MountId;
	floor: number;
	room: number;
	x: number;
	y: number;
}

/** The animals of a playthrough. */
export interface MountProgress {
	/** The ones the character calmed, in order. */
	found: MountId[];
	/** The one that comes along, chosen at the ranch, or null for the last one calmed. */
	chosen: MountId | null;
	/** Whether the character was told of the ranch. */
	isRanchTold: boolean;
	/** Where the next one is, once for each floor, so whoever leaves it for later finds it in its place. */
	waiting: WaitingMount[];
}

/** A playthrough that has met no animal. */
export function noMounts(): MountProgress {
	return { found: [], chosen: null, isRanchTold: false, waiting: [] };
}

/** The animals as a save keeps them; one from before there were any has met none. */
export const MOUNTS_SCHEMA = s.defaulted(
	s.object({
		found: s.array(s.enum_(MOUNTS)),
		chosen: s.defaulted(s.nullable(s.enum_(MOUNTS)), null),
		isRanchTold: s.defaulted(s.boolean(), false),
		waiting: s.array(
			s.object({
				kind: s.enum_(MOUNTS),
				floor: s.number(),
				room: s.number(),
				x: s.number(),
				y: s.number(),
			}),
		),
	}),
	noMounts,
);
