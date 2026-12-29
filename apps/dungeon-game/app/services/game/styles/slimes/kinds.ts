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

/** The blows the helmet of a rust slime stops before it falls off, which a blunt one knocks off at once. */
export const RUST_SLIME = { stops: 2 } as const;

/** How each half of a crimson slime goes off: the seconds alone, the ones it swells for, and its blast. */
export const CRIMSON_SLIME = {
	after: 3.5,
	swells: 1,
	radius: 27,
	power: 0.9,
	foes: 1.6,
	burn: 0.6,
} as const;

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
	/** The one of the garden, with a flower that lets its pollen out around it wherever it lands. */
	"pink-slime": defineSlime(
		{
			species: {
				stratum: "forest",
				speed: 42,
				moves: [{ ...HOP, id: "pollen-hop", rest: 1.9 }],
			},
			nature: { weak: "fire", resists: ["water", "light"] },
		},
		{ pollen: { radius: 30, opens: 0.2, lasts: 1, slows: 1.4 } },
	),
	/** The one of the nest, which goes up out of sight and comes down on its own shadow. */
	"sky-slime": defineSlime({
		species: {
			stratum: "forest",
			sight: 140,
			moves: [
				{
					id: "sky-leap",
					kind: "dive",
					mark: "slam",
					windup: 0.5,
					rest: 1.4,
					cost: 34,
					range: { from: 0, to: 150 },
					time: 1.25,
					radius: 20,
				},
			],
		},
		nature: { weak: "lightning", resists: ["wind", "blunt"] },
	}),
	/** The one of the castle, which lives on the wounds it makes. */
	"wine-slime": defineSlime(
		{
			species: { stratum: "frozen", speed: 46, power: 1.2 },
			nature: { weak: "light", resists: ["darkness", "slash"] },
		},
		{ drinks: 0.5 },
	),
	/** The one of the mountain, whose horn drives into the floor and shakes it wherever it lands. */
	"indigo-slime": defineSlime(
		{
			species: {
				stratum: "frozen",
				speed: 38,
				moves: [
					{
						...HOP,
						id: "quake-hop",
						windup: 0.6,
						rest: 1.25,
						range: { from: 0, to: 70 },
						speed: 200,
					},
				],
			},
			nature: { weak: "fire", resists: ["earth", "blunt"] },
		},
		{ quakes: { radius: 32, power: 0.7 } },
	),
	/** The one of the swamp, which waits in the mud with only its eyes out. */
	"olive-slime": defineSlime({
		species: { role: "ambusher", stratum: "ruins", hides: true, speed: 44 },
		nature: { weak: "lightning", resists: ["water", "blunt"] },
	}),
	/** The one of the temple of the serpents, which spits the venom it has in its stripes. */
	"striped-slime": defineSlime({
		species: {
			stratum: "ruins",
			sight: 140,
			moves: [
				{ ...HOP, id: "striped-hop", range: { from: 0, to: 42 } },
				{
					id: "striped-spit",
					kind: "shoot",
					shot: "venom",
					windup: 0.6,
					rest: 1.1,
					cost: 30,
					range: { from: 38, to: 130 },
					speed: 125,
					power: 0.7,
					effects: { poison: 2.5 },
				},
			],
		},
		nature: { weak: "ice", resists: ["darkness", "slash"] },
	}),
	/** The one of the fortress, with a helmet some orc lost. */
	"rust-slime": defineSlime(
		{
			species: { stratum: "forge", speed: 36, protection: 0.4, power: 1.05 },
			nature: { weak: "lightning", resists: ["slash", "earth"] },
		},
		RUST_SLIME,
	),
	/** The one of the gate, whose halves swell and burst when they are left alone. */
	"crimson-slime": defineSlime(
		{
			species: { stratum: "forge", speed: 44, power: 1.4 },
			nature: { weak: "ice", resists: ["darkness", "earth"] },
		},
		{ bursts: CRIMSON_SLIME },
	),
	/** The one of the forest, which leaves a trail of poison behind each hop. */
	"purple-slime": defineSlime({
		species: {
			stratum: "forest",
			speed: 42,
			moves: [
				{
					...HOP,
					id: "purple-hop",
					effects: { poison: 1.5 },
					trail: { kind: "venom", lasts: 1.8, radius: 8 },
				},
			],
		},
		nature: { weak: "wind", resists: ["water", "darkness"] },
	}),
	/** The one of the marsh, whose cap bursts in spores as it splits. */
	"orange-slime": defineSlime(
		{
			species: { stratum: "forest", speed: 38 },
			nature: { weak: "fire", resists: ["blunt", "water"] },
		},
		{ spores: { radius: 28, power: 0.4, poison: 2.5 } },
	),
	/** The one of the loom, which sticks to whoever it reaches until they shake it off. */
	"silk-slime": defineSlime(
		{
			species: { stratum: "forest", speed: 46, moves: [{ ...HOP, id: "silk-hop", power: 0.7 }] },
			nature: { weak: "fire", resists: ["slash", "wind"] },
		},
		{ clings: { holds: 3, rests: 1.6 } },
	),
	/** The one of the ruins, whose halves drink themselves whole in the water. */
	"blue-slime": defineSlime(
		{
			species: { stratum: "ruins", power: 1.2 },
			nature: { weak: "lightning", resists: ["fire", "slash"] },
		},
		{ soaks: 3 },
	),
	/** The one of the sunken temple, which lands with a wave that pushes everybody away. */
	"turquoise-slime": defineSlime(
		{
			species: { stratum: "ruins", moves: [{ ...HOP, id: "wave-hop", rest: 1.2 }] },
			nature: { weak: "ice", resists: ["fire", "wind"] },
		},
		{
			quakes: {
				radius: 36,
				power: 0.35,
				kind: "wave",
				damage: "water",
				effects: { drag: -30 },
			},
		},
	),
	/** The one of the nest of the hydra, which splits in three as its heads do. */
	"coral-slime": defineSlime({
		species: {
			stratum: "ruins",
			speed: 38,
			falls: { kind: "split", into: 3, unless: "earth", crowd: 7 },
		},
		nature: { weak: "earth", resists: ["pierce", "light"] },
	}),
	/** The one of the forge, which leaves fire behind each hop. */
	"red-slime": defineSlime({
		species: {
			stratum: "forge",
			speed: 42,
			power: 1.35,
			moves: [
				{
					...HOP,
					id: "red-hop",
					effects: { burn: 1 },
					trail: { kind: "fire", lasts: 1.4, radius: 8 },
				},
			],
		},
		nature: { weak: "water", resists: ["slash", "wind"] },
	}),
	/** The one of the rivers of lava, which swims under the floor and is hard as a stone once it cools. */
	"lava-slime": defineSlime(
		{
			species: {
				stratum: "forge",
				speed: 30,
				power: 1.4,
				moves: [
					{ ...HOP, id: "lava-hop", windup: 0.6, range: { from: 0, to: 50 } },
					{
						id: "lava-swim",
						kind: "dive",
						mark: "fire",
						windup: 0.6,
						rest: 1.4,
						cost: 34,
						range: { from: 0, to: 200 },
						cooldown: 5,
						blind: true,
						time: 1.6,
						radius: 15,
						travels: 88,
						effects: { burn: 1 },
					},
				],
			},
			nature: { weak: "water", resists: ["slash", "pierce"] },
		},
		{ cools: { after: 4.5 } },
	),
	/** The one of the city of bronze, which keeps its plate in front of it. */
	"bronze-slime": defineSlime(
		{
			species: { stratum: "forge", speed: 32, power: 1.35 },
			nature: { weak: "blunt", resists: ["slash", "pierce"] },
		},
		{ plated: true },
	),
	/** The one of the frozen floors, so cold that it slows whoever it touches. */
	"white-slime": defineSlime({
		species: {
			stratum: "frozen",
			power: 1.2,
			moves: [{ ...HOP, id: "cold-hop", effects: { slow: 2.2 } }],
		},
		nature: { weak: "fire", resists: ["water", "wind"] },
	}),
	/** The one of the crypt, clear as the ice it waits on, which slides a long way with each hop. */
	"clear-slime": defineSlime({
		species: {
			role: "ambusher",
			stratum: "frozen",
			hides: true,
			speed: 40,
			power: 1.25,
			moves: [{ ...HOP, id: "ice-slide", range: { from: 0, to: 110 }, time: 0.75, rest: 1.2 }],
		},
		nature: { weak: "light", resists: ["pierce", "water"] },
	}),
	/** The one of the lair of the wolf, which hunts in a pack and runs faster the more of them there are. */
	"silver-slime": defineSlime(
		{
			species: { stratum: "frozen", speed: 40, power: 1.05 },
			nature: { weak: "lightning", resists: ["wind", "slash"] },
		},
		{ packs: { each: 0.18, most: 0.72 } },
	),
	/** The one of the Abyss, which puts out the light wherever it lands. */
	"black-slime": defineSlime(
		{
			species: { stratum: "frozen", speed: 44, power: 1.3 },
			nature: { weak: "light", resists: ["darkness", "fire"] },
			roams: "abyss",
		},
		{ leaves: { kind: "shade", radius: 34, lasts: 5 } },
	),
	/** The one of the lair of the dragons, which takes the breath of one after another. */
	"shifting-slime": defineSlime(
		{
			species: { stratum: "forge", power: 1.3, moves: [{ ...HOP, id: "shifting-hop", rest: 1.2 }] },
			nature: { weak: "wind", resists: ["fire", "ice"] },
			roams: "abyss",
		},
		{
			turns: {
				each: 6,
				coats: [
					{
						quakes: { radius: 28, power: 0.6, kind: "fire", damage: "fire", effects: { burn: 1 } },
					},
					{
						quakes: { radius: 28, power: 0.5, kind: "ice", damage: "ice", effects: { slow: 1.5 } },
						leaves: { kind: "frost", radius: 26, lasts: 4 },
					},
					{
						quakes: { radius: 28, power: 0.5, kind: "venom", effects: { poison: 2 } },
						leaves: { kind: "sprouts", radius: 24, lasts: 4 },
					},
				],
			},
		},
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
