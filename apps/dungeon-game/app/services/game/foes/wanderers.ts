/**
 * The wanderers: foes there is only one of, who come up to a floor for one day of each week. Each has
 * a way of fighting of its own, and adding a name to the list and to {@link WANDERER_SPECIES} is enough
 * for it to take its turn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "../types";

import type { Species } from "./species";

/** Every wanderer, in no order: each playthrough shuffles its own. */
export const WANDERERS = [
	"bellringer",
	"lantern-moth",
	"quarry-ram",
] as const satisfies ReadonlyArray<FoeSpecies>;

/** One of the wanderers. */
export type WandererSpecies = (typeof WANDERERS)[number];

/** Whether a species is one of the wanderers. */
export function isWanderer(species: FoeSpecies): species is WandererSpecies {
	return (WANDERERS as ReadonlyArray<FoeSpecies>).includes(species);
}

/**
 * What every wanderer shares: it sleeps until somebody comes close, so its room can be left alone, and
 * only a blow that breaks its armor or stuns stops what it is doing.
 */
const WANDERER = {
	role: "wanderer",
	stratum: "caves",
	sight: 92,
	patience: { base: 0.4, each: 0 },
} as const satisfies Partial<Species>;

/** The numbers and the attacks of each wanderer. */
export const WANDERER_SPECIES = {
	/** Tolls twice: around it first and under it after, so the way out is in and then away. */
	bellringer: {
		...WANDERER,
		manner: "approach",
		speed: 30,
		power: 2.6,
		protection: 1.6,
		life: 11,
		moves: [
			{
				id: "toll",
				kind: "slam",
				mark: "shock",
				at: "self",
				shape: "ring",
				windup: 1,
				rest: 0.5,
				cost: 30,
				range: { from: 0, to: 110 },
				blind: true,
				radius: 18,
				count: 12,
				apart: 62,
				cooldown: 3.5,
				next: "knell",
			},
			{
				id: "knell",
				kind: "slam",
				mark: "slam",
				at: "self",
				windup: 0.95,
				rest: 1.7,
				cost: 26,
				range: { from: 0, to: 400 },
				blind: true,
				radius: 44,
				follow: true,
			},
			{
				id: "bell",
				kind: "sweep",
				windup: 0.7,
				rest: 1.1,
				cost: 26,
				range: { from: 0, to: 40 },
				reach: 36,
				arc: 1.3,
				time: 0.24,
				step: 60,
			},
		],
	},
	/** Closes a ring of embers around the character, and goes out to come down inside it. */
	"lantern-moth": {
		...WANDERER,
		manner: "flutter",
		speed: 62,
		power: 2.4,
		protection: 0.4,
		life: 11,
		moves: [
			{
				id: "embers",
				kind: "slam",
				mark: "fire",
				at: "hero",
				shape: "ring",
				windup: 0.9,
				rest: 0.4,
				cost: 22,
				range: { from: 0, to: 200 },
				radius: 11,
				count: 7,
				apart: 50,
				lasts: 2.4,
				power: 0.7,
				effects: { burn: 1.5 },
				cooldown: 6,
				next: "snuff",
			},
			{
				id: "snuff",
				kind: "dive",
				mark: "slam",
				windup: 0.6,
				rest: 1.6,
				cost: 30,
				range: { from: 0, to: 400 },
				blind: true,
				time: 1.3,
				radius: 19,
				follow: true,
			},
			{
				id: "flare",
				kind: "shoot",
				shot: "fire",
				windup: 0.8,
				rest: 1.3,
				cost: 30,
				range: { from: 0, to: 170 },
				speed: 92,
				count: 8,
				spread: Math.PI / 4,
			},
		],
	},
	/** Runs three times without a pause, and leaves the floor broken wherever it was led. */
	"quarry-ram": {
		...WANDERER,
		manner: "circle",
		speed: 56,
		power: 2.6,
		protection: 1.8,
		life: 11,
		moves: [
			...(["charge", "charge-2", "charge-3"] as const).map((id, index) => ({
				id,
				kind: "run" as const,
				windup: index === 0 ? 0.85 : 0.6,
				rest: index === 2 ? 2 : 0.5,
				cost: 20,
				range: { from: index === 0 ? 30 : 0, to: index === 0 ? 170 : 400 },
				time: 0.62,
				speed: 235,
				touch: 14,
				trail: { kind: "rubble" as const, lasts: 1.6, radius: 9 },
				...(index === 0 ? { cooldown: 4 } : { follow: true }),
				...(index === 2 ? {} : { next: index === 0 ? "charge-2" : "charge-3" }),
			})),
			{
				id: "quake",
				kind: "slam",
				mark: "rubble",
				at: "self",
				shape: "line",
				windup: 0.85,
				rest: 1.2,
				cost: 26,
				range: { from: 0, to: 130 },
				radius: 16,
				count: 5,
				gap: 0.16,
				apart: 26,
			},
		],
	},
} as const satisfies Readonly<Record<WandererSpecies, Species>>;
