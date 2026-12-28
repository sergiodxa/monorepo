/**
 * The variants of the slime, one for each style of floors, besides the common one and the golden one that turn up
 * anywhere. Each is a few numbers and a few powers out of the ones all of them share.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Slime } from "./slime";
import type { SlimeSpecies } from "./species";

import { defineSlime, HOP } from "./slime";

/** The blows the crystals of a crystal slime stop, and how many it leaves besides its own. */
export const CRYSTAL_SLIME = { stops: 2, sheds: 2 } as const;

/** The seconds a golden slime runs for before it is gone. */
export const GOLDEN_SLIME = { flees: 20 } as const;

/** The slimes by species. */
export const SLIMES: Readonly<Record<SlimeSpecies, Slime>> = {
	/** The green one, which only hops and splits. */
	slime: defineSlime({ nature: { weak: "ice", resists: ["slash", "water"] }, roams: "anywhere" }),
	/** The one of the caves, charged like a cloud. */
	"yellow-slime": defineSlime(
		{ nature: { weak: "earth", resists: ["lightning", "slash"] } },
		{ shocks: 0.45 },
	),
	/** The one of the burrow, which goes under the floor and comes up below whoever it is after. */
	"brown-slime": defineSlime({
		species: {
			moves: [
				{
					id: "slime-sink",
					kind: "dive",
					mark: "rubble",
					windup: 0.5,
					rest: 1.3,
					cost: 34,
					range: { from: 0, to: 220 },
					blind: true,
					time: 1.7,
					radius: 14,
					travels: 92,
				},
			],
		},
		nature: { weak: "wind", resists: ["earth", "blunt"] },
	}),
	/** The one of the catacombs, with the bones of somebody inside. */
	"gray-slime": defineSlime(
		{ species: { speed: 34 }, nature: { weak: "light", resists: ["darkness", "pierce"] } },
		{ raises: "skeleton" },
	),
	/** The one of the mine, full of the crystals it ate. */
	"crystal-slime": defineSlime(
		{
			species: { speed: 34, protection: 0.4 },
			nature: { weak: "blunt", resists: ["pierce", "slash"] },
		},
		CRYSTAL_SLIME,
	),
	/** The one of the labyrinth, which rushes along its corridors. */
	"sand-slime": defineSlime(
		{
			species: {
				speed: 44,
				sight: 140,
				moves: [
					{ ...HOP, id: "sand-hop", range: { from: 0, to: 40 } },
					{
						id: "slime-rush",
						kind: "run",
						windup: 0.6,
						rest: 1,
						cost: 36,
						range: { from: 34, to: 170 },
						time: 1,
						speed: 200,
						stun: 1.1,
					},
				],
			},
			nature: { weak: "water", resists: ["earth", "wind"] },
		},
		{ splashes: { radius: 24, power: 0.7 } },
	),
	/** The golden one, which only wants to get away. */
	"golden-slime": defineSlime(
		{
			species: {
				role: "rusher",
				manner: "timid",
				speed: 84,
				sight: 400,
				power: 0,
				protection: 0.6,
				life: 1,
				falls: undefined,
				moves: [{ ...HOP, id: "golden-hop", range: { from: 0, to: 0 } }],
			},
			nature: { weak: "ice", resists: ["slash", "fire"] },
			roams: "anywhere",
		},
		GOLDEN_SLIME,
	),
};
