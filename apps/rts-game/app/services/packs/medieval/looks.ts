/**
 * How the medieval game looks. A figure is put together from its clothes, its headgear and what it
 * holds; anything else is a list of solids in tiles, with `team` for the color of its side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Look, Solid } from "~/resources/art/look";

import {
	cannon,
	castle as deckCastle,
	crew,
	fire,
	hull,
	mast,
	oars,
	shields,
	slantedSail,
	squareSail,
} from "~/resources/art/ship";
import {
	BEAM,
	LIMEWASH,
	ASHLAR,
	DRESSED,
	FORT,
	RED_TILE,
	SHINGLE,
	STRAW,
	trunk,
	crown,
	wheels,
	onWall,
	windowOn,
	timbers,
	post,
	barrel,
	sack,
	banner,
	hanging,
	stall,
	cart,
	well,
	teamBand,
	framed,
	doorOn,
	openingOn,
	chimney,
	logs,
	rocks,
	bush,
	fence,
	merlons,
	squareTower,
	roundTower,
	target,
	dummy,
	haystack,
} from "~/resources/art/timber";

/** Bushes of berries, veins of gold and stone, and trees. */
const NATURE: Record<string, Look> = {
	tree: {
		model: {
			solids: [
				{ patch: [0, 0, 0.95, 0.95], color: "#564f2c", material: "earth" },
				...trunk([0, 0, 0, 0.03, 0, 0.62, 0.085], 0.055),
				...trunk([0, 0, 0.03, 0.17, 0.06, -0.02, 0.05], 0.02),
				...trunk([0, 0, 0.03, -0.06, 0.17, -0.02, 0.05], 0.02),
				...trunk([0.02, 0, 0.45, 0.24, 0.08, 0.8, 0.04], 0.02),
				...trunk([0.02, 0, 0.45, -0.18, 0.16, 0.8, 0.04], 0.02),
				...crown([0.02, -0.02, 1.02, 0.4], "#4c6420"),
				...crown([0.32, 0.02, 0.84, 0.25], "#475e1f"),
				...crown([-0.24, 0.28, 0.82, 0.25], "#556b24"),
				...crown([0.14, 0.32, 0.86, 0.24], "#506622"),
				...crown([-0.3, -0.14, 0.94, 0.27], "#4a6120"),
				...crown([0.24, -0.28, 1, 0.27], "#42591c"),
				...crown([0.16, 0.08, 1.28, 0.24], "#526924"),
				...crown([-0.16, 0.04, 1.32, 0.25], "#5a7027"),
				...crown([0.02, -0.12, 1.46, 0.2], "#5d7429"),
			],
		},
	},
	berries: {
		model: {
			solids: [
				{ patch: [0, 0, 1, 1], color: "#5d5630", material: "earth" },
				...bush(-0.17, -0.06, 0.21, "#4f6b28"),
				...bush(0.16, 0.12, 0.2, "#5b782e"),
				...bush(0.14, -0.2, 0.17, "#496325"),
				...scattered(26, (turn, far, high): Solid => ({
					ball: [
						Math.cos(turn) * far * 0.36,
						Math.sin(turn) * far * 0.34 + 0.02,
						0.1 + high * 0.26,
						0.027,
					],
					color: "#b8283c",
				})),
			],
		},
	},
	fish: { model: { solids: shoal() } },
	"gold-mine": {
		model: {
			solids: [
				{ patch: [0, 0, 1.15, 1.15], color: "#7d6c49", material: "earth" },
				...rocks(
					[
						[-0.14, -0.12, 0.14, 0.27],
						[0.18, 0.02, 0.1, 0.22],
						[-0.08, 0.22, 0.07, 0.17],
						[0.32, 0.28, 0.03, 0.09],
						[-0.36, 0.08, 0.04, 0.12],
					],
					"#7d705a",
				),
				{ ball: [-0.05, 0.02, 0.28, 0.15], isJagged: true, color: "#d9a62c", material: "gold" },
				{ ball: [0.24, 0.16, 0.16, 0.13], isJagged: true, color: "#e3b43a", material: "gold" },
				{ ball: [-0.2, -0.02, 0.33, 0.1], isJagged: true, color: "#e8bd45", material: "gold" },
				{ ball: [0.02, 0.33, 0.11, 0.1], isJagged: true, color: "#d9a62c", material: "gold" },
				{ ball: [-0.3, 0.26, 0.05, 0.07], isJagged: true, color: "#e3b43a", material: "gold" },
				{ ball: [0.38, 0.08, 0.05, 0.06], isJagged: true, color: "#e3b43a", material: "gold" },
			],
		},
	},
	"stone-mine": {
		model: {
			solids: [
				{ patch: [0, 0, 1.15, 1.15], color: "#79705c", material: "earth" },
				...rocks(
					[
						[-0.14, -0.1, 0.17, 0.3],
						[-0.06, 0.24, 0.07, 0.18],
						[0.36, 0.26, 0.03, 0.1],
					],
					"#8b8d90",
				),
				...rocks(
					[
						[0.2, 0.04, 0.13, 0.24],
						[-0.36, 0.12, 0.05, 0.13],
						[0.14, 0.38, 0.02, 0.09],
					],
					"#a0a19f",
				),
				...rocks(
					[
						[0.02, -0.02, 0.36, 0.14],
						[0.3, -0.22, 0.04, 0.12],
					],
					"#b2b1ab",
				),
			],
		},
	},
};

/** Fish that jump and swim just under the water, with the rings they leave on it. */
function shoal(): Solid[] {
	return [
		{ patch: [0, 0, 1.1, 1.1], color: "#1f4f72", material: "plain" },
		...ripple(-0.16, -0.14, 0.19),
		...ripple(0.2, 0.16, 0.16),
		...ripple(0.2, 0.16, 0.08),
		...ripple(-0.2, 0.26, 0.1),
		...fish([-0.16, -0.14, 0.1], 20, 0.5),
		...fish([0.2, 0.16, 0.07], 200, 0.9),
		...fish([0.24, -0.22, 0.012], 75, 0),
		...fish([-0.24, 0.24, 0.012], -40, 0),
		...fish([0.02, 0.02, 0.012], 130, 0),
		...fish([0.02, 0.36, 0.012], 10, 0),
	];
}

/** A broken ring of light on the water. */
function ripple(x: number, y: number, radius: number): Solid[] {
	return Array.from({ length: 18 }, (_, step) => step)
		.filter((step) => step % 6 !== 5)
		.map((step): Solid => {
			let [from, to] = [(step / 18) * Math.PI * 2, ((step + 1) / 18) * Math.PI * 2];
			return {
				limb: [
					x + Math.cos(from) * radius,
					y + Math.sin(from) * radius,
					0,
					x + Math.cos(to) * radius,
					y + Math.sin(to) * radius,
					0,
					0.009,
				],
				color: "#86b7cf",
			};
		});
}

/** A fish that points some degrees around, with its nose up by a slope. */
function fish([x, y, z]: [number, number, number], turn: number, slope: number): Solid[] {
	let angle = (turn * Math.PI) / 180;
	let at = (far: number, side = 0, up = 0): [number, number, number] => [
		x + Math.cos(angle) * far - Math.sin(angle) * side,
		y + Math.sin(angle) * far + Math.cos(angle) * side,
		z + far * slope + up,
	];
	/** One in the air shines, and one under the water is only its back. */
	let isOut = slope > 0;
	let skin = { color: isOut ? "#b9c8d0" : "#3c6a84", material: isOut ? "metal" : "plain" } as const;
	let fin = { color: isOut ? "#7f97a4" : "#315a73" };
	return [
		{ limb: [...at(0.05), ...at(-0.09), 0.04], end: 0.014, ...skin },
		{ limb: [...at(0.05), ...at(0.095), 0.038], end: 0.02, ...skin },
		{ limb: [...at(-0.1), ...at(-0.155, 0.035, isOut ? 0.03 : 0), 0.014], end: 0.02, ...fin },
		{ limb: [...at(-0.1), ...at(-0.155, -0.035, isOut ? -0.03 : 0), 0.014], end: 0.02, ...fin },
		{ limb: [...at(0.03, 0, 0.035), ...at(-0.03, 0, 0.05), 0.012], end: 0.005, ...fin },
	];
}

/** Small things spread over a round: the turn, how far out and how high each is, from 0 to 1. */
function scattered(
	count: number,
	draw: (turn: number, far: number, high: number) => Solid,
): Solid[] {
	return Array.from({ length: count }, (_, index) =>
		draw(index * 2.4, 0.55 + ((index * 7) % 10) / 20, ((index * 3) % 11) / 11),
	);
}

/** Those on foot, on a horse, and the siege engines. */
const UNITS: Record<string, Look> = {
	villager: {
		figure: {
			cloth: "team",
			trim: "#e9e0c8",
			shirt: "#e4d8b8",
			apron: "#8a5a32",
			legs: "#6a543a",
			head: "bare",
			headColor: "#5c3a22",
			hair: "#5c3a22",
			beard: "#5c3a22",
			held: "tool",
		},
	},
	swordsman: {
		figure: {
			cloth: "team",
			trim: "#ece6d6",
			plate: "#c9d0d6",
			plume: "team",
			hasMail: true,
			legs: "#5a4a3a",
			head: "nasal",
			headColor: "#d3d9de",
			held: "sword",
			shield: "team",
		},
	},
	spearman: {
		figure: {
			cloth: "team",
			trim: "#ece6d6",
			shirt: "#d9cca6",
			legs: "#5f4d38",
			head: "nasal",
			headColor: "#aeb4ba",
			held: "spear",
		},
	},
	archer: {
		figure: {
			cloth: "#7a5230",
			trim: "team",
			shirt: "#e4d8b8",
			hasQuiver: true,
			legs: "#55452f",
			head: "hood",
			headColor: "team",
			beard: "#4a3020",
			held: "bow",
		},
	},
	skirmisher: {
		figure: {
			cloth: "#8a6a42",
			trim: "team",
			shirt: "#8a6a42",
			legs: "#6d5a40",
			head: "bare",
			headColor: "#6b4526",
			hair: "#6b4526",
			held: "spear",
			shield: "team",
		},
	},
	scout: {
		figure: {
			cloth: "team",
			trim: "#ece6d6",
			shirt: "#d9cca6",
			legs: "#5b4a35",
			head: "cap",
			headColor: "#7a5836",
			held: "sword",
			mount: { kind: "horse", color: "#8f5f36", cloth: "team" },
		},
	},
	knight: {
		figure: {
			cloth: "team",
			trim: "#ece6d6",
			plate: "#c9d0d6",
			plume: "team",
			hasMail: true,
			legs: "#8d949c",
			head: "nasal",
			headColor: "#d5dbe1",
			held: "sword",
			shield: "team",
			cape: "team",
			mount: { kind: "horse", color: "#54402f", cloth: "team", isBarded: true },
		},
	},
	monk: {
		figure: {
			cloth: "#6f4c30",
			trim: "team",
			legs: "#6f4a2c",
			head: "hood",
			headColor: "team",
			beard: "#8d8478",
			held: "staff",
			isRobed: true,
		},
	},
	longbowman: {
		figure: {
			cloth: "team",
			trim: "#ece6d6",
			shirt: "#d9cca6",
			cape: "#4d6636",
			hasQuiver: true,
			legs: "#4c4a36",
			head: "hood",
			headColor: "#4d6636",
			beard: "#6b4526",
			held: "bow",
		},
	},
	"axe-thrower": {
		figure: {
			cloth: "#7a5636",
			trim: "team",
			shirt: "#d9a577",
			cape: "team",
			legs: "#5f4d38",
			head: "horns",
			headColor: "#a9a08a",
			hair: "#a8602a",
			beard: "#a8602a",
			held: "axe",
		},
	},
	"horse-archer": {
		figure: {
			cloth: "team",
			trim: "#d8b354",
			hasQuiver: true,
			legs: "#6b4a2e",
			head: "cap",
			headColor: "#5c3a22",
			beard: "#2f2018",
			held: "bow",
			mount: { kind: "horse", color: "#b88a56", cloth: "team", mane: "#e6d8b8" },
		},
	},
	ram: {
		model: {
			turns: true,
			solids: [
				{ box: [0, 0, 0.17, 0.92, 0.44, 0.07], color: "#7d5a35", material: "wood" },
				...[-0.4, 0, 0.4].flatMap((x) =>
					[-0.18, 0.18].map((y): Solid => {
						return { box: [x, y, 0.24, 0.05, 0.05, 0.3], color: "#6a4a2c", material: "wood" };
					}),
				),
				{
					roof: [-0.02, 0, 0.48, 1.02, 0.66, 0.3],
					color: "#76543a",
					material: "planks",
					along: "x",
				},
				{ limb: [-0.46, 0, 0.79, 0.44, 0, 0.79, 0.03], color: "#5a3d25", material: "wood" },
				{ box: [0, 0.12, 0.7, 0.3, 0.02, 0.02], color: "#5a3d25" },
				{ roof: [-0.02, 0, 0.51, 0.36, 0.69, 0.31], color: "team", material: "wool", along: "x" },
				{ limb: [-0.3, 0, 0.36, 0.62, 0, 0.36, 0.065], color: "#7a5632", material: "wood" },
				{
					limb: [0.6, 0, 0.36, 0.72, 0, 0.36, 0.085],
					end: 0.05,
					color: "#8a9198",
					material: "metal",
				},
				{ limb: [0.3, 0, 0.36, 0.36, 0, 0.36, 0.076], color: "#4b4640", material: "metal" },
				...wheels(0.3, 0.27, 0.16),
			],
		},
	},
	mangonel: {
		model: {
			turns: true,
			recoils: true,
			solids: [
				{ box: [0, 0.17, 0.17, 0.95, 0.07, 0.11], color: "#7d5a35", material: "wood" },
				{ box: [0, -0.17, 0.17, 0.95, 0.07, 0.11], color: "#7d5a35", material: "wood" },
				{ box: [-0.38, 0, 0.18, 0.08, 0.36, 0.08], color: "#6a4a2c", material: "wood" },
				{ box: [0.38, 0, 0.18, 0.08, 0.36, 0.08], color: "#6a4a2c", material: "wood" },
				{ box: [0.1, 0.17, 0.28, 0.07, 0.06, 0.36], color: "#7d5a35", material: "wood" },
				{ box: [0.1, -0.17, 0.28, 0.07, 0.06, 0.36], color: "#7d5a35", material: "wood" },
				{ box: [0.1, 0, 0.62, 0.09, 0.44, 0.08], color: "#8a6239", material: "wood" },
				{ box: [0.1, 0, 0.6, 0.1, 0.16, 0.11], color: "team", material: "wool" },
				{ box: [-0.36, 0, 0.27, 0.2, 0.3, 0.03], color: "team", material: "wool" },
				{ tube: [0.05, 0, 0.24, 0.06, 0.1], color: "#c8b083", material: "thatch" },
				{ limb: [0.12, 0, 0.3, -0.42, 0, 0.62, 0.036], color: "#a4753f", material: "wood" },
				{ dome: [-0.44, 0, 0.6, 0.1], stretch: [1, 1, 0.5], color: "#6a4a2c", material: "wood" },
				{ ball: [-0.44, 0, 0.68, 0.085], color: "#8d9096", material: "rock", isJagged: true },
				...wheels(0.32, 0.25, 0.17),
			],
		},
	},
};

/** Those who came with each age, the caravan, the king, and the machines that break walls. */
const LATER: Record<string, Look> = {
	militia: {
		figure: {
			cloth: "team",
			trim: "#ece6d6",
			shirt: "#d9cca6",
			legs: "#6a543a",
			head: "cap",
			headColor: "#7a5836",
			hair: "#6b4526",
			held: "sword",
		},
	},
	champion: {
		figure: {
			cloth: "team",
			trim: "#d8b354",
			plate: "#d5dbe1",
			hasMail: true,
			legs: "#8d949c",
			head: "nasal",
			headColor: "#e0c068",
			plume: "team",
			held: "greatsword",
		},
	},
	pikeman: {
		figure: {
			cloth: "team",
			trim: "#ece6d6",
			hasMail: true,
			legs: "#5f4d38",
			head: "brim",
			headColor: "#b9bfc5",
			beard: "#6b4526",
			held: "pike",
		},
	},
	halberdier: {
		figure: {
			cloth: "team",
			trim: "#d8b354",
			plate: "#c9d0d6",
			shirt: "#8f2f2a",
			legs: "#4a4038",
			head: "brim",
			headColor: "#d5dbe1",
			held: "halberd",
		},
	},
	crossbowman: {
		figure: {
			cloth: "team",
			trim: "#ece6d6",
			shirt: "#8a6a42",
			hasQuiver: true,
			legs: "#55452f",
			head: "brim",
			headColor: "#a3a9af",
			held: "crossbow",
		},
	},
	"hand-cannoneer": {
		figure: {
			cloth: "team",
			trim: "#2f2a26",
			shirt: "#d8c8a0",
			apron: "#5c3d24",
			legs: "#4a4038",
			head: "hood",
			headColor: "#5b4a3a",
			beard: "#4a3020",
			held: "gun",
		},
	},
	petard: {
		figure: {
			cloth: "#6b5138",
			trim: "team",
			shirt: "#d9a577",
			apron: "#3f2a1a",
			legs: "#55452f",
			head: "turban",
			headColor: "team",
			beard: "#4a3020",
			held: "keg",
		},
	},
	king: {
		figure: {
			cloth: "team",
			trim: "#e6c763",
			shirt: "#efe6d2",
			cape: "#8f2430",
			legs: "#5a4a3a",
			head: "crown",
			headColor: "#e6c04a",
			hair: "#8d8478",
			beard: "#a9a094",
			held: "sword",
		},
	},
	"light-cavalry": {
		figure: {
			cloth: "team",
			trim: "#ece6d6",
			hasMail: true,
			legs: "#5b4a35",
			head: "nasal",
			headColor: "#b9bfc5",
			held: "sword",
			shield: "team",
			mount: { kind: "horse", color: "#d8d0c2", cloth: "team", mane: "#8d8478" },
		},
	},
	paladin: {
		figure: {
			cloth: "team",
			trim: "#e6c763",
			plate: "#dfe5ea",
			plume: "#f0e6d0",
			hasMail: true,
			legs: "#8d949c",
			head: "nasal",
			headColor: "#e6c763",
			held: "lance",
			shield: "team",
			cape: "#efe6d2",
			mount: { kind: "horse", color: "#d8d0c2", cloth: "team", mane: "#efe6d2", isBarded: true },
		},
	},
	"camel-rider": {
		figure: {
			cloth: "#e4d8b8",
			trim: "team",
			legs: "#8a7452",
			skin: "#b57f50",
			head: "turban",
			headColor: "team",
			beard: "#2f2018",
			held: "sword",
			shield: "team",
			mount: { kind: "camel", color: "#c49a62", cloth: "team" },
		},
	},
	"war-elephant": {
		figure: {
			cloth: "team",
			trim: "#d8b354",
			hasMail: true,
			legs: "#6b4a2e",
			skin: "#a9714a",
			head: "turban",
			headColor: "team",
			beard: "#2f2018",
			held: "spear",
			mount: { kind: "elephant", color: "#85807a", cloth: "team" },
		},
	},
	"trade-cart": {
		figure: {
			cloth: "team",
			trim: "#ece6d6",
			shirt: "#e4d8b8",
			legs: "#6a543a",
			head: "straw",
			headColor: "#cbb06a",
			held: "none",
			mount: { kind: "horse", color: "#7a5232", cloth: "team", tow: wagon() },
		},
	},
	scorpion: { model: { turns: true, solids: scorpion(false), strikes: scorpion(true) } },
	trebuchet: { model: { turns: true, solids: trebuchet(false), strikes: trebuchet(true) } },
	"trebuchet-packed": { model: { turns: true, solids: packedTrebuchet() } },
	"bombard-cannon": { model: { turns: true, solids: bombard(0), strikes: bombard(0.12) } },
	"siege-tower": { model: { turns: true, solids: siegeTower() } },
};

/** A covered wagon with its shafts, behind the horse that pulls it. */
function wagon(): Solid[] {
	let wood = { color: "#7d5a35", material: "wood" } as const;
	let side = { color: "#94693a", material: "planks" } as const;
	return [
		...[1, -1].map((way): Solid => {
			return { limb: [-0.95, way * 0.16, 0.36, 0.12, way * 0.17, 0.56, 0.02], ...wood };
		}),
		{ box: [-1.18, 0, 0.32, 0.86, 0.46, 0.05], ...side },
		{ box: [-1.18, 0.23, 0.37, 0.86, 0.03, 0.17], ...side },
		{ box: [-1.18, -0.23, 0.37, 0.86, 0.03, 0.17], ...side },
		{ box: [-1.6, 0, 0.37, 0.03, 0.46, 0.17], ...side },
		{ box: [-0.76, 0, 0.37, 0.03, 0.46, 0.17], ...side },
		...sack(-0.95, 0.06, 0.37),
		...barrel(-0.92, -0.12, 0.37),
		{ box: [-1.28, 0, 0.5, 0.56, 0.42, 0.16], color: "#e9e0c8", material: "cloth" },
		{ ball: [-1.28, 0, 0.62, 0.24], stretch: [1.18, 0.92, 1], color: "#e9e0c8", material: "cloth" },
		{ box: [-1.28, 0, 0.5, 0.2, 0.465, 0.2], color: "team", material: "wool" },
		{
			ball: [-1.28, 0, 0.635, 0.235],
			stretch: [0.42, 0.98, 1.03],
			color: "team",
			material: "wool",
		},
		{ limb: [-1.18, -0.3, 0.24, -1.18, 0.3, 0.24, 0.025], ...wood },
		...[0.27, -0.27].map((y): Solid => {
			return { wheel: [-1.18, y, 0.24, 0.24], spokes: 8, color: "#6a4c30", material: "wood" };
		}),
	];
}

/** A crossbow as big as a cart, its arms drawn or loose. */
function scorpion(isLoose: boolean): Solid[] {
	let wood = { color: "#7d5a35", material: "wood" } as const;
	let iron = { color: "#5a5f66", material: "metal" } as const;
	let rope = "#d8cba8";
	let nut = isLoose ? 0.2 : -0.22;
	let reach = isLoose ? 0.3 : 0.12;
	return [
		{ box: [-0.02, 0.13, 0.17, 0.7, 0.06, 0.09], ...wood },
		{ box: [-0.02, -0.13, 0.17, 0.7, 0.06, 0.09], ...wood },
		{ box: [0.2, 0, 0.18, 0.08, 0.32, 0.07], ...wood },
		{ box: [-0.26, 0, 0.18, 0.08, 0.32, 0.07], ...wood },
		{ limb: [0.16, 0.11, 0.26, 0.08, 0, 0.5, 0.034], ...wood },
		{ limb: [0.16, -0.11, 0.26, 0.08, 0, 0.5, 0.034], ...wood },
		{ limb: [-0.24, 0, 0.26, -0.02, 0, 0.48, 0.034], ...wood },
		{ box: [0.02, 0, 0.5, 0.84, 0.09, 0.07], color: "#94693a", material: "wood" },
		{ box: [0.24, 0, 0.47, 0.1, 0.44, 0.06], ...wood },
		{ box: [0.24, 0, 0.68, 0.1, 0.44, 0.05], ...wood },
		{ box: [0.24, 0, 0.73, 0.11, 0.2, 0.03], color: "team", material: "wool" },
		{ box: [-0.26, 0, 0.57, 0.18, 0.13, 0.03], color: "team", material: "wool" },
		{ box: [-0.4, 0, 0.49, 0.05, 0.16, 0.09], ...iron },
		{ limb: [-0.36, -0.14, 0.53, -0.36, 0.14, 0.53, 0.018], ...iron },
		...[1, -1].flatMap((side): Solid[] => [
			{ tube: [0.24, side * 0.16, 0.51, 0.05, 0.19], color: "#c8b083", material: "thatch" },
			{ box: [0.24, side * 0.22, 0.47, 0.11, 0.04, 0.26], ...iron },
			{ limb: [0.24, side * 0.18, 0.6, reach, side * 0.52, 0.6, 0.032], end: 0.018, ...wood },
			{ limb: [reach, side * 0.51, 0.6, nut, 0, 0.6, 0.009], color: rope },
		]),
		...(isLoose
			? []
			: ([
					{ limb: [-0.22, 0, 0.605, 0.52, 0, 0.605, 0.017], color: "#c89b62", material: "wood" },
					{
						limb: [0.5, 0, 0.605, 0.62, 0, 0.605, 0.034],
						end: 0.006,
						color: "#ccd3da",
						material: "metal",
					},
				] satisfies Solid[])),
		...wheels(0.22, 0.21, 0.16),
	];
}

/** A tall frame whose beam throws a stone when its weight falls. */
function trebuchet(isThrown: boolean): Solid[] {
	let wood = { color: "#7d5a35", material: "wood" } as const;
	let dark = { color: "#5f432a", material: "wood" } as const;
	let axle = 1.12;
	/** How far the beam is from upright, toward the back. */
	let lean = isThrown ? -0.22 : 2.02;
	let alongBeam = (far: number): [number, number, number] => [
		-Math.sin(lean) * far,
		0,
		axle + Math.cos(lean) * far,
	];
	let [tip, foot] = [alongBeam(1.12), alongBeam(-0.36)];
	let stone: [number, number, number] = isThrown
		? [tip[0] + 0.1, 0, tip[2] + 0.3]
		: [tip[0] + 0.5, 0, 0.24];
	return [
		...[0.24, -0.24].flatMap((y): Solid[] => [
			{ box: [0, y, 0.02, 1.5, 0.09, 0.1], ...wood },
			{ limb: [-0.52, y, 0.1, 0, y * 0.85, axle, 0.04], ...wood },
			{ limb: [0.52, y, 0.1, 0, y * 0.85, axle, 0.04], ...wood },
			{ limb: [0, y, 0.1, 0, y * 0.85, axle, 0.036], ...wood },
			{ limb: [-0.27, y * 0.93, 0.6, 0.27, y * 0.93, 0.6, 0.028], ...dark },
			{ wheel: [0.6, y * 1.35, 0.13, 0.13], spokes: 6, color: "#6a4c30", material: "wood" },
			{ wheel: [-0.6, y * 1.35, 0.13, 0.13], spokes: 6, color: "#6a4c30", material: "wood" },
		]),
		...[-0.66, -0.25, 0.25, 0.66].map((x): Solid => {
			return { box: [x, 0, 0.04, 0.09, 0.56, 0.08], ...dark };
		}),
		{ box: [0.1, 0, 0.12, 0.9, 0.36, 0.03], color: "#94693a", material: "planks" },
		{ limb: [0, -0.28, axle, 0, 0.28, axle, 0.045], color: "#4b4640", material: "metal" },
		{ limb: [...foot, ...tip, 0.055], end: 0.03, color: "#94693a", material: "wood" },
		{ limb: [...alongBeam(0.42), ...alongBeam(0.56), 0.056], color: "team", material: "wool" },
		{ limb: [...alongBeam(0.8), ...alongBeam(0.88), 0.047], color: "team", material: "wool" },
		{ limb: [...foot, foot[0], 0, foot[2] - 0.12, 0.02], ...dark },
		{ box: [foot[0], 0, foot[2] - 0.46, 0.36, 0.3, 0.34], color: "#6a4a2c", material: "planks" },
		{ box: [foot[0], 0, foot[2] - 0.38, 0.375, 0.315, 0.06], color: "#4b4640", material: "metal" },
		...[-0.08, 0.02, 0.1].map((x, index): Solid => ({
			ball: [foot[0] + x, index * 0.08 - 0.08, foot[2] - 0.11, 0.075],
			isJagged: true,
			color: "#8d9096",
			material: "rock",
		})),
		{ limb: [...tip, ...stone, 0.009], color: "#d8cba8" },
		{ limb: [tip[0], 0.02, tip[2], stone[0], 0.05, stone[2], 0.007], color: "#d8cba8" },
		{ ball: [...stone, 0.1], isJagged: true, color: "#8d9096", material: "rock" },
		{ box: [0.63, 0, 0.12, 0.04, 0.04, 0.5], ...wood },
		{ box: [0.63, 0.1, 0.44, 0.03, 0.22, 0.17], color: "team", material: "cloth" },
	];
}

/** The same taken apart on a cart, to go from one place to another. */
function packedTrebuchet(): Solid[] {
	let wood = { color: "#7d5a35", material: "wood" } as const;
	return [
		{ box: [0, 0.18, 0.2, 1.3, 0.08, 0.1], ...wood },
		{ box: [0, -0.18, 0.2, 1.3, 0.08, 0.1], ...wood },
		...[-0.5, 0, 0.5].map((x): Solid => ({ box: [x, 0, 0.22, 0.09, 0.44, 0.08], ...wood })),
		{ box: [0, 0, 0.3, 1.2, 0.42, 0.03], color: "#94693a", material: "planks" },
		{
			limb: [-0.78, 0.08, 0.42, 0.72, 0.08, 0.44, 0.06],
			end: 0.035,
			color: "#94693a",
			material: "wood",
		},
		{ limb: [-0.6, -0.04, 0.4, 0.5, -0.04, 0.4, 0.042], ...wood },
		{ limb: [-0.56, -0.13, 0.4, 0.54, -0.13, 0.4, 0.042], ...wood },
		{ limb: [-0.5, -0.09, 0.48, 0.5, -0.09, 0.48, 0.042], ...wood },
		{ box: [-0.38, 0, 0.44, 0.32, 0.34, 0.26], color: "#6a4a2c", material: "planks" },
		{ box: [-0.38, 0, 0.5, 0.335, 0.355, 0.05], color: "#4b4640", material: "metal" },
		{ box: [0.18, 0, 0.36, 0.26, 0.46, 0.17], color: "team", material: "wool" },
		{ ball: [0.45, -0.02, 0.52, 0.08], isJagged: true, color: "#8d9096", material: "rock" },
		{ limb: [0.62, 0.12, 0.25, 0.98, 0, 0.16, 0.026], ...wood },
		{ limb: [0.62, -0.12, 0.25, 0.98, 0, 0.16, 0.026], ...wood },
		...wheels(0.42, 0.27, 0.2),
	];
}

/** A cannon of iron rings on two wheels, pushed back as far as it is told. */
function bombard(back: number): Solid[] {
	let wood = { color: "#6f4e2e", material: "wood" } as const;
	let iron = { color: "#6d6a63", material: "metal" } as const;
	let hoop = { color: "#45433f", material: "metal" } as const;
	let at = (far: number): [number, number, number] => [far - back, 0, 0.39 + far * 0.13];
	return [
		{ limb: [0.06 - back, 0.09, 0.28, -0.66 - back, 0.05, 0.05, 0.045], ...wood },
		{ limb: [0.06 - back, -0.09, 0.28, -0.66 - back, -0.05, 0.05, 0.045], ...wood },
		{ box: [-0.6 - back, 0, 0.03, 0.12, 0.2, 0.06], ...wood },
		{ box: [0.02 - back, 0, 0.24, 0.3, 0.26, 0.09], ...wood },
		{ box: [-0.28 - back, 0, 0.21, 0.16, 0.2, 0.04], color: "team", material: "wool" },
		{ limb: [0.04 - back, -0.27, 0.27, 0.04 - back, 0.27, 0.27, 0.032], ...hoop },
		{ limb: [...at(-0.28), ...at(0.52), 0.115], end: 0.1, ...iron },
		...[-0.24, -0.02, 0.2, 0.42].map((far): Solid => {
			return { limb: [...at(far), ...at(far + 0.03), 0.126], ...hoop };
		}),
		{ limb: [...at(0.06), ...at(0.13), 0.125], color: "team", material: "wool" },
		{ limb: [...at(0.5), ...at(0.55), 0.122], ...hoop },
		{ ball: [...at(0.605), 0.082], color: "#14110e" },
		{ ball: [...at(-0.42), 0.05], ...hoop },
		...(back > 0
			? ([
					{ ball: [...at(0.82), 0.13], color: "#ffcf66", material: "glow" },
					{ ball: [...at(1.02), 0.17], color: "#d8d4cb", material: "cloth" },
					{ ball: [...at(1.2), 0.11], color: "#c4c0b8", material: "cloth" },
				] satisfies Solid[])
			: []),
		...[0.25, -0.25].map((y): Solid => {
			return {
				wheel: [0.04 - back, y, 0.26, 0.26],
				spokes: 10,
				color: "#6a4c30",
				material: "wood",
			};
		}),
	];
}

/** A tower on wheels as tall as a wall, covered in hides, with a bridge at its top. */
function siegeTower(): Solid[] {
	let wood = { color: "#74512f", material: "wood" } as const;
	let planks = { color: "#80592f", material: "planks" } as const;
	let hide = { color: "#8d6a48", material: "leather" } as const;
	return [
		{ box: [0, 0, 0.16, 0.86, 0.66, 0.09], ...wood },
		{ box: [0, 0, 0.25, 0.7, 0.54, 0.62], ...planks },
		{ box: [0, 0, 0.87, 0.62, 0.48, 0.62], ...planks },
		...[0.25, 0.87, 1.49].map((z): Solid => {
			let less = z * 0.07;
			return { box: [0, 0, z - 0.02, 0.76 - less, 0.6 - less, 0.05], ...wood };
		}),
		...[1, -1].flatMap((side): Solid[] => [
			{ box: [0.355, side * 0.13, 0.32, 0.02, 0.22, 0.5], ...hide },
			{ box: [0.315, side * 0.12, 0.92, 0.02, 0.2, 0.5], ...hide },
			{ box: [side * 0.17, 0.275, 0.32, 0.28, 0.02, 0.5], ...hide },
			{ box: [side * 0.17, -0.275, 0.32, 0.28, 0.02, 0.5], ...hide },
			{ box: [0, side * 0.25, 1.28, 0.3, 0.02, 0.17], color: "team", material: "wool" },
			{ box: [0, side * 0.24, 1.53, 0.58, 0.03, 0.2], ...planks },
			{ box: [0, side * 0.255, 1.6, 0.6, 0.02, 0.09], color: "team", material: "wool" },
		]),
		{ box: [-0.29, 0, 1.53, 0.03, 0.48, 0.2], ...planks },
		{ box: [0.3, 0, 1.52, 0.04, 0.44, 0.38], ...planks },
		{ box: [0.325, 0, 1.6, 0.015, 0.2, 0.2], color: "team", material: "wool" },
		...[0.44, 1.08].flatMap((z): Solid[] => [
			{ box: [0.37 - z * 0.03, 0, z, 0.03, 0.08, 0.2], color: "#1d1712" },
			{ box: [0, 0.285 - z * 0.03, z, 0.07, 0.03, 0.18], color: "#1d1712" },
			{ box: [0, -0.285 + z * 0.03, z, 0.07, 0.03, 0.18], color: "#1d1712" },
		]),
		...[0.36, -0.36].map((x): Solid => {
			return { limb: [x, 0.26, 0.28, x * 0.86, 0.21, 1.5, 0.026], ...wood };
		}),
		...[0.36, -0.36].map((x): Solid => {
			return { limb: [x, -0.26, 0.28, x * 0.86, -0.21, 1.5, 0.026], ...wood };
		}),
		{ limb: [0.3, 0.2, 1.88, -0.26, 0.22, 1.72, 0.008], color: "#c8b083" },
		{ limb: [0.3, -0.2, 1.88, -0.26, -0.22, 1.72, 0.008], color: "#c8b083" },
		{ limb: [-0.38, 0.1, 0.25, -0.33, 0.1, 1.5, 0.016], ...wood },
		{ limb: [-0.38, -0.1, 0.25, -0.33, -0.1, 1.5, 0.016], ...wood },
		...Array.from({ length: 8 }, (_, step): Solid => {
			let z = 0.34 + step * 0.15;
			return {
				limb: [-0.375 + step * 0.005, 0.1, z, -0.375 + step * 0.005, -0.1, z, 0.012],
				...wood,
			};
		}),
		...wheels(0.28, 0.37, 0.18),
	];
}

/** Those who sail. */
const SAILOR: Figure = {
	cloth: "#e4d8b8",
	trim: "team",
	legs: "#5f4d38",
	head: "bare",
	headColor: "#5c3a22",
	hair: "#5c3a22",
	beard: "#5c3a22",
	held: "none",
};

/** Those who fight from a deck. */
const MARINE: Figure = {
	cloth: "team",
	trim: "#ece6d6",
	shirt: "#d9cca6",
	legs: "#55452f",
	head: "nasal",
	headColor: "#aeb4ba",
	held: "bow",
};

/** Plain sailcloth, and cloth with the stripes of the side. */
const CANVAS = { color: "#e6dcc2", material: "cloth" } as const;
const STRIPED = { color: "team", material: "stripes" } as const;

/** What sails. Each faces the bow, with the water at its waist. */
const SHIPS: Record<string, Look> = {
	"fishing-ship": { model: { turns: true, solids: fishingShip() } },
	"transport-ship": { model: { turns: true, solids: transportShip() } },
	"trade-cog": { model: { turns: true, solids: tradeCog() } },
	galley: { model: { turns: true, solids: galley() } },
	galleon: { model: { turns: true, solids: galleon() } },
	"fire-ship": { model: { turns: true, solids: fireShip(false), strikes: fireShip(true) } },
	"demolition-ship": { model: { turns: true, solids: demolitionShip() } },
	"cannon-galleon": {
		model: { turns: true, solids: cannonGalleon(false), strikes: cannonGalleon(true) },
	},
	longboat: { model: { turns: true, solids: longboat() } },
};

/** A small boat with a net over its side and the day's catch. */
function fishingShip(): Solid[] {
	return [
		...hull({ long: 1.2, half: 0.23, high: [0.22, 0.3, 0.38], stern: 0.45, color: "#94693a" }),
		...mast(0.12, 0.1, 1.2, 0.2),
		...slantedSail(0.1, 0.4, [0.85, 0.87], CANVAS),
		...crew(SAILOR, [-0.36, -0.02, 0.13], 90),
		{ box: [0.33, 0, 0.1, 0.2, 0.2, 0.12], color: "#80592f", material: "planks" },
		...[-0.05, 0, 0.05].map((y, index): Solid => ({
			ball: [0.33 + (index % 2) * 0.04, y, 0.225, 0.04],
			stretch: [1.6, 0.6, 0.6],
			color: "#a9b8c0",
			material: "metal",
		})),
		{ limb: [-0.12, 0.14, 0.24, -0.2, 0.36, 0.5, 0.014], color: "#7a5632", material: "wood" },
		{
			sail: [
				[-0.38, 0.25, 0.02],
				[0.02, 0.25, 0.02],
				[-0.02, 0.24, 0.27],
				[-0.32, 0.24, 0.27],
			],
			belly: 0.05,
			color: "#8a7c58",
			material: "mail",
		},
		...barrel(-0.12, -0.08, 0.1, 0.8),
	];
}

/** A broad and low ship with room for an army. */
function transportShip(): Solid[] {
	return [
		...hull({ long: 1.9, half: 0.4, high: [0.32, 0.44, 0.48], stern: 0.6, color: "#80592f" }),
		...mast(0.05, 0.2, 1.56, 0.36),
		...squareSail(0.05, 0.66, [0.96, 0.94], CANVAS),
		{ box: [-0.4, 0, 0.2, 0.4, 0.44, 0.03], color: "#5a3d25", material: "planks" },
		{ box: [0.5, 0.1, 0.2, 0.22, 0.22, 0.18], color: "#94693a", material: "planks" },
		{ box: [0.46, -0.13, 0.2, 0.2, 0.2, 0.15], color: "#80592f", material: "planks" },
		...sack(-0.34, 0.1, 0.23),
		...sack(-0.44, -0.08, 0.23),
		...barrel(-0.2, -0.14, 0.2),
		...crew(SAILOR, [-0.72, 0, 0.24]),
		...crew({ ...MARINE, held: "spear", shield: "team" }, [0.28, -0.2, 0.2]),
	];
}

/** A round ship of merchants, tall at both ends. */
function tradeCog(): Solid[] {
	return [
		...hull({ long: 1.55, half: 0.36, high: [0.4, 0.52, 0.6], stern: 0.62, color: "#94693a" }),
		...mast(0.04, 0.28, 1.62, 0.32),
		...squareSail(0.04, 0.78, [0.94, 0.94], STRIPED),
		...deckCastle(-0.6, 0.38, [0.32, 0.44, 0.2]),
		...barrel(0.34, 0.1, 0.28),
		...barrel(0.36, -0.1, 0.28),
		...sack(-0.2, 0.14, 0.28),
		...sack(-0.24, -0.1, 0.28),
		{ box: [-0.05, -0.18, 0.28, 0.18, 0.18, 0.15], color: "#80592f", material: "planks" },
		{ limb: [-0.12, 0.2, 0.36, 0.14, 0.2, 0.36, 0.05], color: "#a8433f", material: "wool" },
		{ limb: [-0.12, 0.2, 0.45, 0.12, 0.2, 0.45, 0.045], color: "#c9973c", material: "wool" },
		{ limb: [0.7, 0, 0.56, 0.98, 0, 0.72, 0.024], color: "#7a5632", material: "wood" },
		...crew({ ...SAILOR, cloth: "team", head: "straw", headColor: "#cbb06a" }, [-0.6, 0, 0.6]),
	];
}

/** A ship of oars with a ram, and archers on its deck. */
function galley(): Solid[] {
	return [
		...hull({ long: 1.95, half: 0.25, high: [0.25, 0.44, 0.36], stern: 0.2, color: "#8a6239" }),
		{ limb: [0.9, 0, 0.1, 1.16, 0, 0.09, 0.05], end: 0.018, color: "#8a6a35", material: "metal" },
		...oars(-0.55, 0.5, 6, 0.24, 0.22),
		...mast(0.12, 0.14, 1.4, 0.22),
		...slantedSail(0.1, 0.5, [1.15, 1.01], STRIPED),
		...crew(MARINE, [0.5, 0, 0.16], 0, true),
		...crew(MARINE, [-0.3, 0.02, 0.15], 90),
		...crew(SAILOR, [-0.72, 0, 0.22]),
	];
}

/** The largest ship of arrows: two masts, and a castle at its stern. */
function galleon(): Solid[] {
	return [
		...hull({ long: 2.2, half: 0.36, high: [0.42, 0.6, 0.58], stern: 0.6, color: "#7d5732" }),
		...mast(0.36, 0.3, 1.74, 0.32),
		...squareSail(0.36, 0.84, [0.96, 1], STRIPED),
		...mast(-0.42, 0.3, 1.56, 0.32),
		...slantedSail(-0.46, 0.92, [0.83, 0.78], CANVAS),
		...deckCastle(-0.84, 0.46, [0.4, 0.46, 0.2]),
		{ limb: [1, 0, 0.56, 1.38, 0, 0.76, 0.028], color: "#7a5632", material: "wood" },
		{ ball: [1.1, 0, 0.5, 0.05], color: "#d8b354", material: "gold" },
		...shields(-0.42, 0.5, 5, 0.34, 0.33),
		...crew(MARINE, [0.72, 0, 0.32], 0, true),
		...crew(MARINE, [-0.06, 0.1, 0.3], 90, true),
		...crew(MARINE, [-0.84, 0.02, 0.69], 90),
	];
}

/** A slim ship with a bronze mouth at its bow, which throws fire. */
function fireShip(isBurning: boolean): Solid[] {
	let bronze = { color: "#9a7636", material: "metal" } as const;
	return [
		...hull({ long: 1.8, half: 0.25, high: [0.27, 0.42, 0.38], stern: 0.24, color: "#5f4630" }),
		...oars(-0.55, 0.3, 5, 0.24, 0.22),
		...mast(-0.12, 0.15, 1.27, 0.22),
		...slantedSail(-0.14, 0.48, [0.99, 0.87], { color: "team", material: "cloth" }),
		{ tube: [0.42, 0, 0.18, 0.13, 0.2], end: 0.11, ...bronze },
		{ dome: [0.42, 0, 0.38, 0.11], ...bronze },
		{ limb: [0.44, 0, 0.34, 0.82, 0, 0.5, 0.05], end: 0.045, ...bronze },
		{ limb: [0.82, 0, 0.5, 1, 0, 0.52, 0.07], end: 0.055, ...bronze },
		{ limb: [0.84, 0.03, 0.56, 0.76, 0.06, 0.66, 0.024], end: 0.006, ...bronze },
		{ limb: [0.84, -0.03, 0.56, 0.76, -0.06, 0.66, 0.024], end: 0.006, ...bronze },
		...(isBurning
			? ([
					{
						limb: [1.06, 0, 0.51, 1.5, 0, 0.4, 0.07],
						end: 0.16,
						color: "#ff8a2a",
						material: "glow",
					},
					{
						limb: [1.04, 0, 0.52, 1.36, 0, 0.45, 0.04],
						end: 0.09,
						color: "#ffe08a",
						material: "glow",
					},
					{ ball: [1.62, 0.05, 0.42, 0.13], isJagged: true, color: "#ff6a1e", material: "glow" },
				] satisfies Solid[])
			: ([{ ball: [1.05, 0, 0.525, 0.05], color: "#ffb13d", material: "glow" }] satisfies Solid[])),
		...fire(0.1, 0.12, 0.16, 0.7),
		...crew({ ...SAILOR, head: "hood", headColor: "team" }, [0.2, -0.08, 0.15]),
		...crew(SAILOR, [-0.62, 0, 0.2]),
	];
}

/** A boat full of powder, with someone brave at the helm. */
function demolitionShip(): Solid[] {
	return [
		...hull({ long: 1.4, half: 0.28, high: [0.24, 0.32, 0.36], stern: 0.6, color: "#6b4d30" }),
		...[-0.06, 0.16, 0.38].flatMap((x) => [...barrel(x, 0.1, 0.12), ...barrel(x, -0.1, 0.12)]),
		...barrel(0.05, 0, 0.38),
		...barrel(0.27, 0, 0.38),
		{ limb: [-0.1, 0.21, 0.3, 0.44, -0.2, 0.32, 0.012], color: "#d8cba8" },
		{ limb: [-0.1, -0.2, 0.3, 0.44, 0.21, 0.32, 0.012], color: "#d8cba8" },
		{ limb: [0.16, 0, 0.64, 0.12, 0.02, 0.74, 0.009], color: "#e4d8b8" },
		{ ball: [0.12, 0.02, 0.76, 0.034], color: "#ffb040", material: "glow" },
		...mast(-0.26, 0.12, 1.25, 0.24),
		...slantedSail(-0.3, 0.52, [0.71, 0.7], { color: "team", material: "cloth" }),
		...crew(SAILOR, [-0.48, 0, 0.14]),
	];
}

/** A heavy ship built around the great cannon at its bow. */
function cannonGalleon(isFiring: boolean): Solid[] {
	let back = isFiring ? 0.08 : 0;
	return [
		...hull({ long: 2.05, half: 0.36, high: [0.4, 0.6, 0.5], stern: 0.62, color: "#6f4c2c" }),
		...cannon(0.66 - back, 0, 0.3, 1.5),
		...(isFiring
			? ([
					{ ball: [1.26, 0, 0.58, 0.12], color: "#ffcf66", material: "glow" },
					{ ball: [1.44, 0, 0.6, 0.17], color: "#d8d4cb", material: "cloth" },
					{ ball: [1.62, 0.03, 0.62, 0.11], color: "#c4c0b8", material: "cloth" },
				] satisfies Solid[])
			: []),
		...mast(0.06, 0.28, 1.69, 0.32),
		...squareSail(0.06, 0.84, [0.94, 0.94], { color: "team", material: "cloth" }),
		...mast(-0.5, 0.28, 1.48, 0.3),
		...slantedSail(-0.54, 0.9, [0.71, 0.7], STRIPED),
		...deckCastle(-0.78, 0.46, [0.38, 0.46, 0.18]),
		...[-0.3, 0, 0.3].flatMap((x) =>
			[1, -1].flatMap((side): Solid[] => [
				{ box: [x, side * 0.345, 0.16, 0.12, 0.03, 0.1], color: "#1d1712" },
				{
					limb: [x, side * 0.3, 0.21, x, side * 0.42, 0.21, 0.03],
					color: "#5a5f66",
					material: "metal",
				},
			]),
		),
		...crew(SAILOR, [0.3, 0.18, 0.28]),
		...crew(MARINE, [-0.78, 0, 0.67]),
	];
}

/** A long and low boat with a beast at its bow and shields along its sides. */
function longboat(): Solid[] {
	let carved = { color: "#6b4526", material: "wood" } as const;
	return [
		...hull({ long: 2.05, half: 0.24, high: [0.22, 0.5, 0.52], stern: 0.05, color: "#8a5f34" }),
		/** The neck and head of the beast, and the curl of its tail. */
		{ limb: [0.98, 0, 0.42, 1.12, 0, 0.72, 0.045], end: 0.038, ...carved },
		{ limb: [1.12, 0, 0.72, 1.08, 0, 0.9, 0.038], end: 0.044, ...carved },
		{ limb: [1.08, 0, 0.92, 1.24, 0, 0.88, 0.05], end: 0.028, ...carved },
		{
			limb: [1.04, 0.02, 0.96, 0.96, 0.05, 1.04, 0.018],
			end: 0.005,
			color: "#d8b354",
			material: "gold",
		},
		{
			limb: [1.04, -0.02, 0.96, 0.96, -0.05, 1.04, 0.018],
			end: 0.005,
			color: "#d8b354",
			material: "gold",
		},
		{ limb: [-0.98, 0, 0.42, -1.12, 0, 0.7, 0.042], end: 0.032, ...carved },
		{ limb: [-1.12, 0, 0.7, -1.02, 0, 0.84, 0.032], end: 0.02, ...carved },
		...oars(-0.6, 0.6, 7, 0.23, 0.2),
		...shields(-0.62, 0.62, 8, 0.235, 0.2),
		...mast(0, 0.1, 1.46, 0.2),
		...squareSail(0, 0.56, [0.99, 0.88], STRIPED),
		...crew(
			{ ...MARINE, head: "horns", beard: "#a8602a", hair: "#a8602a", held: "axe", shield: "team" },
			[0.56, 0, 0.12],
		),
		...crew({ ...MARINE, head: "horns", beard: "#8a5a32", hair: "#8a5a32" }, [-0.34, 0, 0.12]),
		...crew(SAILOR, [-0.72, 0, 0.18]),
	];
}

/** The heart of a town: a hall with a wing, its bell tower, and the market on its square. */
function townCenter(): Solid[] {
	let tile = { color: RED_TILE, material: "tiles" } as const;
	let stone = { color: ASHLAR, material: "stone" } as const;
	let dressed = { color: DRESSED, material: "stone" } as const;
	let wash = { color: LIMEWASH, material: "plaster" } as const;
	let wood = { color: BEAM, material: "wood" } as const;
	let [hallFront, hallEnd, wingFront, wingEnd] = [0.2, 0.62, 0.72, -0.72];
	return [
		{ patch: [0, 0, 4.1, 4.1], color: "#8d7a56", material: "earth" },
		{ patch: [0.25, 0.75, 3.1, 2.4], color: "#a3977f", material: "cobble" },
		/** The hall. */
		{ box: [-0.55, -0.75, 0, 2.34, 1.9, 0.12], ...dressed },
		{ box: [-0.55, -0.75, 0, 2.26, 1.82, 0.78], ...stone },
		{ box: [-0.55, -0.75, 0.78, 2.34, 1.9, 0.62], ...wash },
		...timbers("y", hallFront, -0.68, hallEnd, 0.78, 0.62),
		...timbers("x", hallEnd, -1.7, hallFront, 0.78, 0.62),
		{ roof: [-0.55, -0.75, 1.36, 2.6, 2.3, 1.1], along: "x", gable: LIMEWASH, ...tile },
		{ limb: [-1.85, -0.75, 2.45, 0.75, -0.75, 2.45, 0.045], color: "#8c4530", material: "rock" },
		/** The wing, with its end to the square. */
		{ box: [-1.22, 0.1, 0, 1, 1.24, 0.78], ...stone },
		{ box: [-1.22, 0.1, 0.78, 1.06, 1.3, 0.55], ...wash },
		...timbers("y", wingFront + 0.03, -1.75, -0.69, 0.78, 0.55),
		...timbers("x", wingEnd + 0.03, 0.2, 0.75, 0.78, 0.55),
		{ roof: [-1.22, -0.08, 1.28, 1.34, 1.98, 0.86], along: "y", gable: LIMEWASH, ...tile },
		{ limb: [-1.22, 0.91, 2.13, -1.22, -0.5, 2.15, 0.04], color: "#8c4530", material: "rock" },
		onWall("y", [wingFront + 0.13, -1.22, 1.33], [0.05, 0.62, 0.05], wood),
		onWall("y", [wingFront + 0.13, -1.22, 1.55], [0.6, 0.05, 0.05], wood),
		...windowOn("y", wingFront + 0.04, -1.22, 0.92),
		...windowOn("y", wingFront - 0.01, -1.22, 0.3, 0.26, 0.26),
		/** The door, under a small porch, up two steps. */
		{ box: [-0.05, 0.42, 0, 0.72, 0.36, 0.08], ...dressed },
		{ box: [-0.05, 0.32, 0.08, 0.6, 0.26, 0.08], ...dressed },
		onWall("y", [0.17, -0.05, 0.16], [0.46, 0.56, 0.06], { color: "#cbbfa4", material: "stone" }),
		onWall("y", [0.2, -0.05, 0.16], [0.34, 0.5, 0.05], { color: "#5b3b20", material: "planks" }),
		...hanging("y", 0.25, -0.44, 0.7, 0.58),
		...hanging("y", 0.25, 0.34, 0.7, 0.58),
		...windowOn("x", hallEnd - 0.03, -0.1, 0.3, 0.22, 0.28),
		/** The chimney. */
		{ box: [-0.9, -1.3, 1.6, 0.26, 0.26, 1.05], color: "#97806a", material: "stone" },
		{ box: [-0.9, -1.3, 2.62, 0.34, 0.34, 0.07], ...dressed },
		/** The bell tower. */
		...bellTower(1.12, -1.1),
		/** The market. */
		...stall(1.18, 0.62),
		...stall(-0.95, 1.42),
		...barrel(1.72, 0.42, 0),
		...barrel(1.76, 0.66, 0, 0.9),
		...barrel(-1.75, 1.02, 0),
		...sack(1.62, 0.96, 0),
		...sack(1.76, 1.06, 0),
		...sack(-1.55, 1.05, 0),
		...cart(1.25, 1.55),
		...well(0.22, 1.38),
		...banner(0.35, 1.84, 0, 1.35),
	];
}

/** A tower with an open belfry under a steep roof. */
function bellTower(x: number, y: number): Solid[] {
	let stone = { color: ASHLAR, material: "stone" } as const;
	let dressed = { color: DRESSED, material: "stone" } as const;
	let solids: Solid[] = [
		{ box: [x, y, 0, 1, 1, 0.16], ...dressed },
		{ box: [x, y, 0.16, 0.88, 0.88, 2], ...stone },
		{ box: [x, y, 1.24, 0.94, 0.94, 0.07], ...dressed },
		{ box: [x, y, 2.16, 1.02, 1.02, 0.1], ...dressed },
		{ box: [x, y, 2.26, 0.62, 0.62, 0.5], color: "#2c2520" },
		{ tube: [x - 0.2, y + 0.37, 2.42, 0.1, 0.17], end: 0.05, color: "#c99a3c", material: "gold" },
		{ box: [x, y, 2.76, 1, 1, 0.1], ...dressed },
		{ pyramid: [x, y, 2.86, 1.2, 1.2, 1.05], color: "#85492d", material: "tiles" },
		{ limb: [x, y, 3.85, x, y, 4.1, 0.02], color: "#6a4a2c", material: "wood" },
		{ ball: [x, y, 4.12, 0.045], color: "#e0b545", material: "gold" },
		...hanging("x", x + 0.46, y, 1.36, 0.66),
		...windowOn("y", y + 0.45, x, 0.62, 0.14, 0.3),
		...windowOn("y", y + 0.45, x, 1.5, 0.14, 0.32),
		...windowOn("x", x + 0.45, y, 0.62, 0.14, 0.3),
	];
	for (let [dx, dy] of [
		[-0.4, -0.4],
		[0.4, -0.4],
		[-0.4, 0.4],
		[0.4, 0.4],
		[0, 0.4],
		[0.4, 0],
	] as const) {
		let wide = dx === 0 || dy === 0 ? 0.08 : 0.17;
		solids.push({ box: [x + dx, y + dy, 2.26, wide, wide, 0.5], ...stone });
	}
	return solids;
}

/** A home: beams over stone, a steep roof, and a shed against its side. */
function house(): Solid[] {
	return [
		{ patch: [0, 0, 2.1, 2.1], color: "#8d7a56", material: "earth" },
		...framed(-0.12, -0.2, [1.3, 1], [0.34, 0.46]),
		...teamBand(-0.12, -0.2, 0.73, [1.34, 1.04]),
		{
			roof: [-0.12, -0.2, 0.76, 1.56, 1.36, 0.8],
			along: "x",
			gable: LIMEWASH,
			color: RED_TILE,
			material: "tiles",
		},
		{ limb: [-0.88, -0.2, 1.55, 0.64, -0.2, 1.55, 0.035], color: "#8c4530", material: "rock" },
		...doorOn("y", 0.32, -0.14),
		...windowOn("y", 0.34, 0.26, 0.44, 0.18, 0.2),
		...windowOn("y", 0.34, -0.55, 0.44, 0.18, 0.2),
		...windowOn("x", 0.57, -0.2, 0.44, 0.18, 0.2),
		...chimney(-0.5, -0.42, 1, 1.72),
		...logs(0.42, 0.62, 0.5, 2, 0.06),
		...barrel(-0.72, 0.5, 0, 0.9),
		...bush(0.82, -0.55, 0.12),
		...bush(-0.45, 0.46, 0.09),
	];
}

/** A round mill of stone with four sails of cloth. */
function mill(): Solid[] {
	let wood = { color: "#6a4a2c", material: "wood" } as const;
	let solids: Solid[] = [
		{ patch: [0, 0, 2.1, 2.1], color: "#96814f", material: "earth" },
		{ tube: [-0.12, -0.12, 0, 0.68, 0.14], color: DRESSED, material: "stone" },
		{ tube: [-0.12, -0.12, 0.14, 0.62, 0.5], end: 0.56, color: ASHLAR, material: "stone" },
		{ tube: [-0.12, -0.12, 0.64, 0.57, 0.07], color: "team", material: "wool" },
		{ tube: [-0.12, -0.12, 0.7, 0.54, 0.75], end: 0.44, color: LIMEWASH, material: "plaster" },
		{ cone: [-0.12, -0.12, 1.42, 0.62, 0.7], color: SHINGLE, material: "shingles" },
		{ limb: [-0.12, 0.1, 1.38, -0.12, 0.58, 1.38, 0.05], ...wood },
		{ ball: [-0.12, 0.6, 1.38, 0.065], ...wood },
		...doorOn("y", 0.46, -0.12, 0.26, 0.42),
		...windowOn("x", 0.38, -0.12, 0.86, 0.14, 0.22),
		...sack(0.36, 0.66, 0),
		...sack(0.52, 0.58, 0),
		...sack(0.46, 0.76, 0),
		...barrel(0.68, 0.2, 0, 0.9),
		{ wheel: [-0.66, 0.72, 0.16, 0.16], color: ASHLAR, material: "rock" },
	];
	for (let [x, z] of [
		[0, 1],
		[0, -1],
		[1, 0],
		[-1, 0],
	] as const) {
		solids.push({
			limb: [-0.12, 0.56, 1.38, -0.12 + x * 0.86, 0.56, 1.38 + z * 0.86, 0.022],
			...wood,
		});
		let isUpright = x === 0;
		let sail: [number, number, number] = isUpright
			? [-0.12 + z * 0.1, 0.57, z > 0 ? 1.6 : 0.56]
			: [-0.12 + x * 0.53, 0.57, 1.38 - (x > 0 ? 0.2 : 0)];
		solids.push({
			box: [...sail, isUpright ? 0.18 : 0.6, 0.02, isUpright ? 0.6 : 0.18],
			color: "#e6dabb",
			material: "cloth",
		});
		for (let step of [0.28, 0.46, 0.64, 0.82]) {
			solids.push(
				isUpright
					? { box: [-0.12 + z * 0.1, 0.585, 1.38 + z * step, 0.2, 0.02, 0.016], ...wood }
					: {
							box: [-0.12 + x * step, 0.585, 1.38 - (x > 0 ? 0.21 : -0.01), 0.016, 0.02, 0.2],
							...wood,
						},
			);
		}
	}
	return solids;
}

/** An open shed, with the wood brought to it. */
function lumberCamp(): Solid[] {
	return [
		{ patch: [0, 0, 2.1, 2.1], color: "#86704a", material: "earth" },
		{ box: [-0.2, -0.82, 0, 1.3, 0.06, 0.72], color: "#7a5834", material: "planks" },
		{ box: [-0.83, -0.45, 0, 0.06, 0.8, 0.72], color: "#7a5834", material: "planks" },
		...post(0.42, -0.08, 0, 0.7),
		...post(-0.2, -0.08, 0, 0.7),
		...post(-0.8, -0.08, 0, 0.7),
		...post(0.42, -0.8, 0, 0.7),
		...teamBand(-0.2, -0.45, 0.66, [1.3, 0.76]),
		{
			roof: [-0.2, -0.45, 0.72, 1.56, 1.14, 0.5],
			along: "x",
			gable: "#7a5834",
			color: SHINGLE,
			material: "shingles",
		},
		...logs(-0.3, -0.45, 0.8, 3, 0.08),
		...logs(-0.1, 0.55, 1.2, 4, 0.088),
		{ tube: [0.7, 0.2, 0, 0.13, 0.2], color: "#6b4d30", material: "wood" },
		{ limb: [0.7, 0.2, 0.22, 0.88, 0.2, 0.46, 0.014], color: "#a4753f", material: "wood" },
		{ box: [0.7, 0.2, 0.19, 0.12, 0.03, 0.08], color: "#aeb4ba", material: "metal" },
		{ box: [0.72, 0.5, 0, 0.14, 0.05, 0.05], turn: 30, color: "#c79c62", material: "wood" },
		{ box: [0.84, 0.38, 0, 0.14, 0.05, 0.05], turn: -40, color: "#c79c62", material: "wood" },
		...banner(0.78, -0.7, 0, 1),
	];
}

/** A stone shed by a pit, with ore in a cart. */
function miningCamp(): Solid[] {
	return [
		{ patch: [0, 0, 2.1, 2.1], color: "#85775a", material: "earth" },
		{ box: [-0.3, -0.35, 0, 1.1, 1, 0.62], color: ASHLAR, material: "rubble" },
		...openingOn("y", 0.14, -0.3, 0, [0.46, 0.44], "#6a4a2c"),
		...windowOn("x", 0.25, -0.35, 0.24, 0.16, 0.18),
		...teamBand(-0.3, -0.35, 0.55, [1.1, 1]),
		{
			roof: [-0.3, -0.35, 0.62, 1.4, 1.32, 0.5],
			along: "y",
			gable: "#7a5834",
			color: SHINGLE,
			material: "shingles",
		},
		{ box: [0.56, 0.42, 0.13, 0.5, 0.32, 0.2], color: "#7d5a35", material: "planks" },
		{ wheel: [0.42, 0.6, 0.1, 0.1], color: "#4b4640", material: "metal" },
		{ wheel: [0.7, 0.6, 0.1, 0.1], color: "#4b4640", material: "metal" },
		{ ball: [0.46, 0.42, 0.34, 0.11], isJagged: true, color: "#dcab32", material: "gold" },
		{ ball: [0.64, 0.4, 0.35, 0.1], isJagged: true, color: "#e3b43a", material: "gold" },
		...rocks(
			[
				[-0.6, 0.56, 0.08, 0.17],
				[-0.34, 0.68, 0.05, 0.13],
				[-0.52, 0.76, 0.03, 0.09],
			],
			"#9a9a97",
		),
		{ limb: [0, 0.4, 0, 0.1, 0.2, 0.5, 0.016], color: "#a4753f", material: "wood" },
		{ limb: [0.0, 0.18, 0.47, 0.2, 0.2, 0.46, 0.018], color: "#aeb4ba", material: "metal" },
		...barrel(0.7, -0.1, 0),
		...banner(0.78, -0.7, 0, 1),
	];
}

/** Rows of wheat between furrows, which villagers walk through. */
function farm(): Solid[] {
	let solids: Solid[] = [{ patch: [0, 0, 2.08, 2.08], color: "#7a5a36", material: "earth" }];
	for (let row = 0; row < 7; row++) {
		let y = -0.81 + row * 0.27;
		solids.push({ box: [0, y, 0, 1.84, 0.13, 0.025], color: "#8a6840", material: "earth" });
		for (let index = 0; index < 9; index++) {
			let x = -0.8 + index * 0.2 + ((row * 5) % 3) * 0.02;
			solids.push({
				ball: [x, y, 0.05, 0.095],
				stretch: [1.15, 0.6, 0.85],
				leaf: 0.03,
				color: (row * 3 + index) % 5 === 0 ? "#8e8f38" : "#b39a40",
				material: "leaves",
			});
		}
	}
	return solids;
}

/** A long hall of soldiers and the yard where they train. */
function barracks(): Solid[] {
	return [
		{ patch: [0, 0, 3.1, 3.1], color: "#93805a", material: "earth" },
		{ patch: [0.75, 0.2, 1.3, 2.4], color: "#a3977f", material: "cobble" },
		...framed(-0.65, 0, [1.3, 2.6], [0.62, 0.5]),
		...teamBand(-0.65, 0, 1.04, [1.34, 2.64]),
		{
			roof: [-0.65, 0, 1.1, 1.62, 2.96, 0.95],
			along: "y",
			gable: LIMEWASH,
			color: RED_TILE,
			material: "tiles",
		},
		{ limb: [-0.65, 1.46, 2.04, -0.65, -1.46, 2.04, 0.04], color: "#8c4530", material: "rock" },
		...doorOn("x", 0.02, 0.5, 0.42, 0.54),
		...windowOn("x", 0.03, -0.75, 0.72, 0.2, 0.24),
		...windowOn("x", 0.03, -0.1, 0.72, 0.2, 0.24),
		...windowOn("x", 0.03, 1.05, 0.72, 0.2, 0.24),
		...windowOn("y", 1.33, -0.65, 0.72, 0.22, 0.24),
		...hanging("y", 1.36, -0.98, 0.62, 0.4),
		...hanging("y", 1.36, -0.32, 0.62, 0.4),
		...squareTower(0.95, -1, 0.62, 1.6),
		...windowOn("x", 1.27, -1, 0.8, 0.1, 0.26),
		...windowOn("y", -0.68, 0.95, 0.8, 0.1, 0.26),
		...dummy(0.65, 0.35),
		...dummy(1.15, 0.35),
		...dummy(0.9, 0.95),
		{ limb: [0.3, 1.32, 0.42, 0.9, 1.32, 0.42, 0.02], color: "#74512f", material: "wood" },
		{ limb: [0.32, 1.32, 0, 0.32, 1.32, 0.44, 0.024], color: "#74512f", material: "wood" },
		{ limb: [0.88, 1.32, 0, 0.88, 1.32, 0.44, 0.024], color: "#74512f", material: "wood" },
		...[0.42, 0.54, 0.66, 0.78].flatMap((x): Solid[] => [
			{ limb: [x, 1.44, 0, x, 1.28, 0.66, 0.012], color: "#a4753f", material: "wood" },
			{
				limb: [x, 1.28, 0.66, x, 1.26, 0.76, 0.02],
				end: 0.003,
				color: "#cfd6db",
				material: "metal",
			},
		]),
		...barrel(1.32, 1.3, 0),
	];
}

/** Targets in a fenced yard before a long shed. */
function range(): Solid[] {
	return [
		{ patch: [0, 0, 3.1, 3.1], color: "#8f8450", material: "earth" },
		...framed(-0.95, -0.1, [0.9, 2.4], [0.4, 0.44]),
		...teamBand(-0.95, -0.1, 0.77, [0.94, 2.44]),
		{
			roof: [-0.95, -0.1, 0.84, 1.2, 2.72, 0.7],
			along: "y",
			gable: LIMEWASH,
			color: STRAW,
			material: "thatch",
		},
		...doorOn("x", -0.48, 0.2, 0.32, 0.46),
		...windowOn("x", -0.47, -0.75, 0.48, 0.2, 0.22),
		...windowOn("x", -0.47, 0.72, 0.48, 0.2, 0.22),
		...windowOn("y", 1.13, -0.95, 0.48, 0.2, 0.22),
		...target(0.2, -1.05),
		...target(0.8, -1.05),
		...target(1.28, -0.6),
		...fence([-0.4, 1.38], [1.4, 1.38]),
		...fence([1.4, -1.35], [1.4, 1.38]),
		{ box: [0.2, 0.98, 0, 0.5, 0.2, 0.2], color: "#80592f", material: "planks" },
		...[0, 0.08, 0.16, 0.24, 0.32].map((x): Solid => {
			return {
				limb: [x + 0.04, 0.98, 0.18, x + 0.06, 0.96, 0.44, 0.012],
				end: 0.016,
				color: "#e6dcc4",
			};
		}),
		...haystack(1.05, 0.8, 0.24),
		...barrel(-0.28, 0.72, 0, 0.9),
		...banner(-0.3, -1.2, 0, 1.2),
	];
}

/** Stalls under one roof, and a paddock. */
function stable(): Solid[] {
	return [
		{ patch: [0, 0, 3.1, 3.1], color: "#93794a", material: "earth" },
		{ box: [-0.15, -0.75, 0, 2.4, 1.2, 0.1], color: DRESSED, material: "stone" },
		{ box: [-0.15, -0.75, 0, 2.3, 1.1, 0.8], color: "#80592f", material: "planks" },
		...timbers("y", -0.19, -1.3, 1, 0.1, 0.7),
		...timbers("x", 1.01, -1.3, -0.2, 0.1, 0.7),
		...[-0.92, -0.15, 0.62].flatMap((x) => [
			...openingOn("y", -0.18, x, 0.1, [0.46, 0.5], "#5a3d25"),
			onWall("y", [-0.1, x, 0.1], [0.46, 0.22, 0.04], { color: "#94693a", material: "planks" }),
		]),
		...teamBand(-0.15, -0.75, 0.74, [2.32, 1.12]),
		{
			roof: [-0.15, -0.75, 0.82, 2.7, 1.54, 0.82],
			along: "x",
			gable: "#80592f",
			color: STRAW,
			material: "thatch",
		},
		...windowOn("x", 1.03, -0.75, 0.92, 0.2, 0.2),
		...fence([-1.4, 1.38], [1.4, 1.38]),
		...fence([1.4, 0], [1.4, 1.38]),
		...fence([-1.4, 0], [-1.4, 1.38]),
		...haystack(-0.95, 0.72, 0.32),
		...haystack(-0.5, 0.95, 0.22),
		{ box: [0.55, 0.8, 0, 0.8, 0.24, 0.2], color: "#74512f", material: "planks" },
		{ box: [0.55, 0.8, 0.17, 0.7, 0.15, 0.035], color: "#4a7388" },
		...barrel(1.18, 0.3, 0),
		...banner(1.28, -1.3, 0, 1.2),
	];
}

/** A forge open to the yard, its fire lit. */
function smithy(): Solid[] {
	return [
		{ patch: [0, 0, 2.1, 2.1], color: "#77694f", material: "earth" },
		{ box: [-0.32, -0.3, 0, 1.06, 1.2, 0.76], color: ASHLAR, material: "rubble" },
		...teamBand(-0.32, -0.3, 0.7, [1.06, 1.2]),
		{
			roof: [-0.32, -0.3, 0.78, 1.34, 1.5, 0.72],
			along: "y",
			gable: LIMEWASH,
			color: RED_TILE,
			material: "tiles",
		},
		...doorOn("y", 0.3, -0.32, 0.3, 0.48),
		{ box: [0.56, -0.62, 0, 0.5, 0.5, 0.42], color: "#7c746a", material: "stone" },
		{ box: [0.56, -0.62, 0.42, 0.36, 0.36, 1.2], color: "#7c746a", material: "stone" },
		{ box: [0.56, -0.62, 1.62, 0.44, 0.44, 0.07], color: DRESSED, material: "stone" },
		onWall("y", [-0.37, 0.56, 0.1], [0.3, 0.2, 0.05], { color: "#ff9a36", material: "glow" }),
		onWall("y", [-0.36, 0.56, 0.1], [0.16, 0.1, 0.05], { color: "#ffd77a", material: "glow" }),
		{ box: [0.55, 0.28, 0, 0.17, 0.17, 0.17], color: "#6b4d30", material: "wood" },
		{ box: [0.55, 0.28, 0.17, 0.12, 0.1, 0.07], color: "#4b4f56", material: "metal" },
		{ box: [0.55, 0.28, 0.24, 0.32, 0.12, 0.07], color: "#5a5f67", material: "metal" },
		{
			limb: [0.7, 0.28, 0.285, 0.82, 0.28, 0.285, 0.035],
			end: 0.006,
			color: "#5a5f67",
			material: "metal",
		},
		...barrel(0.84, -0.12, 0),
		{ tube: [0.84, -0.12, 0.25, 0.08, 0.01], color: "#4d7384", material: "glass" },
		...[-0.12, 0, 0.12].map((x): Solid => {
			return {
				limb: [x + 0.12, 0.42, 0.02, x + 0.12, 0.33, 0.62, 0.016],
				end: 0.008,
				color: "#cfd6db",
				material: "metal",
			};
		}),
		...rocks(
			[
				[-0.68, 0.56, 0.05, 0.12],
				[-0.52, 0.66, 0.03, 0.09],
				[-0.8, 0.68, 0.02, 0.08],
			],
			"#2f2d2c",
		),
	];
}

/** A lone tower, its merlons wider than its walls. */
function tower(): Solid[] {
	return [
		{ patch: [0, 0, 1.3, 1.3], color: "#8d7a56", material: "earth" },
		...squareTower(0, 0, 0.7, 1.75),
		...doorOn("y", 0.35, 0, 0.22, 0.4),
		...[0.75, 1.2].flatMap((z) => [
			onWall("y", [0.35, 0, z], [0.07, 0.24, 0.03], { color: "#1d1712" }),
			onWall("x", [0.35, 0, z], [0.07, 0.24, 0.03], { color: "#1d1712" }),
		]),
		...banner(-0.05, 0.05, 1.88, 0.8),
	];
}

/** A church with a tall tower, buttresses and colored glass. */
function monastery(): Solid[] {
	let stone = { color: "#b1a68f", material: "stone" } as const;
	let glass = { color: "#5c7fae", material: "glass" } as const;
	return [
		{ patch: [0, 0, 3.1, 3.1], color: "#7f7d4e", material: "earth" },
		{ patch: [0.2, 1, 1, 1.1], color: "#a3977f", material: "cobble" },
		{ box: [-0.25, -0.15, 0, 1.5, 2.3, 0.12], color: DRESSED, material: "stone" },
		{ box: [-0.25, -0.15, 0, 1.36, 2.2, 1.15], ...stone },
		...teamBand(-0.25, -0.15, 1.06, [1.36, 2.2]),
		{
			roof: [-0.25, -0.15, 1.15, 1.64, 2.44, 1.1],
			along: "y",
			gable: "#b1a68f",
			color: "#5d6068",
			material: "shingles",
		},
		...[-0.9, -0.3, 0.3].flatMap((y): Solid[] => [
			onWall("x", [0.43, y + 0.28, 0.4], [0.18, 0.46, 0.03], glass),
			onWall("x", [0.44, y + 0.28, 0.4], [0.02, 0.46, 0.04], { color: "#4b4640" }),
			{ box: [0.5, y, 0, 0.16, 0.12, 0.82], ...stone },
			{ roof: [0.5, y, 0.82, 0.2, 0.16, 0.1], along: "x", color: DRESSED, material: "stone" },
		]),
		{ wheel: [-0.25, 1.09, 1.52, 0.25], color: DRESSED, material: "rock" },
		{ wheel: [-0.25, 1.11, 1.52, 0.19], color: "#a8433f", material: "glass" },
		{ wheel: [-0.25, 1.12, 1.52, 0.08], color: "#e0b545", material: "glass" },
		onWall("y", [0.97, -0.25, 0], [0.56, 0.62, 0.06], { color: DRESSED, material: "stone" }),
		...doorOn("y", 0.99, -0.25, 0.36, 0.52),
		{ box: [0.95, -0.95, 0, 0.8, 0.8, 0.14], color: DRESSED, material: "stone" },
		{ box: [0.95, -0.95, 0.14, 0.7, 0.7, 2.1], ...stone },
		{ box: [0.95, -0.95, 1.3, 0.76, 0.76, 0.06], color: DRESSED, material: "stone" },
		...teamBand(0.95, -0.95, 2.1, [0.7, 0.7]),
		{ box: [0.95, -0.95, 2.22, 0.82, 0.82, 0.08], color: DRESSED, material: "stone" },
		{ pyramid: [0.95, -0.95, 2.3, 0.86, 0.86, 1.3], color: "#5d6068", material: "shingles" },
		{ limb: [0.95, -0.95, 3.55, 0.95, -0.95, 3.86, 0.018], color: "#e0b545", material: "gold" },
		{ limb: [0.88, -0.88, 3.74, 1.02, -1.02, 3.74, 0.018], color: "#e0b545", material: "gold" },
		...openingOn("x", 1.3, -0.95, 1.56, [0.2, 0.4], DRESSED),
		...openingOn("y", -0.6, 0.95, 1.56, [0.2, 0.4], DRESSED),
		...windowOn("x", 1.3, -0.95, 0.6, 0.12, 0.34),
		...bush(0.95, 0.35, 0.15),
		...bush(0.8, 1.1, 0.13),
		...bush(-1.1, 1.12, 0.14),
	];
}

/** Where engines are put together, one of them half done in the yard. */
function workshop(): Solid[] {
	let timber = { color: "#a4753f", material: "wood" } as const;
	return [
		{ patch: [0, 0, 3.1, 3.1], color: "#8d7750", material: "earth" },
		...framed(-0.62, -0.35, [1.4, 2.1], [0.36, 0.7]),
		...teamBand(-0.62, -0.35, 0.99, [1.44, 2.14]),
		...openingOn("x", 0.09, -0.1, 0, [0.9, 0.78], BEAM),
		...windowOn("x", 0.11, -1.08, 0.55, 0.2, 0.26),
		...windowOn("y", 0.73, -0.62, 0.55, 0.24, 0.26),
		{
			roof: [-0.62, -0.35, 1.06, 1.74, 2.46, 0.9],
			along: "y",
			gable: LIMEWASH,
			color: SHINGLE,
			material: "shingles",
		},
		{ limb: [-0.62, 0.86, 1.95, -0.62, -1.56, 1.95, 0.035], color: "#5a3d25", material: "wood" },
		{ box: [0.85, -0.42, 0.16, 0.08, 1, 0.1], ...timber },
		{ box: [1.2, -0.42, 0.16, 0.08, 1, 0.1], ...timber },
		{ box: [1.02, -0.86, 0.17, 0.42, 0.08, 0.08], ...timber },
		{ box: [1.02, 0.02, 0.17, 0.42, 0.08, 0.08], ...timber },
		{ box: [0.85, -0.5, 0.26, 0.07, 0.08, 0.42], ...timber },
		{ box: [1.2, -0.5, 0.26, 0.07, 0.08, 0.42], ...timber },
		{ box: [1.02, -0.5, 0.66, 0.5, 0.09, 0.08], ...timber },
		{ wheel: [0.4, 1.02, 0.22, 0.22], spokes: 8, color: "#6a4c30", material: "wood" },
		{ wheel: [0.72, 1.12, 0.22, 0.22], spokes: 8, color: "#6a4c30", material: "wood" },
		...logs(-0.6, 1.15, 0.9, 3, 0.07),
		{ box: [1.1, 0.8, 0, 0.6, 0.3, 0.26], color: "#80592f", material: "planks" },
		{ box: [1.1, 0.8, 0.26, 0.66, 0.36, 0.03], ...timber },
		{ limb: [0.95, 0.78, 0.31, 1.2, 0.84, 0.31, 0.018], color: "#aeb4ba", material: "metal" },
		...rocks(
			[
				[1.32, 1.24, 0.07, 0.1],
				[1.12, 1.32, 0.07, 0.1],
				[1.22, 1.28, 0.2, 0.09],
			],
			"#8d9096",
		),
		...banner(1.32, -1.3, 0, 1.2),
	];
}

/** Walls between four round towers, a gate, and a keep over it all. */
function castle(): Solid[] {
	let stone = { color: FORT, material: "stone" } as const;
	let slate = { color: "#5d6068", material: "shingles" } as const;
	return [
		{ patch: [0, 0, 4.2, 4.2], color: "#82734f", material: "earth" },
		{ box: [0, 0, 0, 3, 3, 0.2], color: ASHLAR, material: "stone" },
		{ box: [0, 0, 0.2, 2.86, 2.86, 1.15], ...stone },
		...teamBand(0, 0, 1.24, [2.86, 2.86]),
		{ box: [0, 0, 1.35, 3, 3, 0.1], color: ASHLAR, material: "stone" },
		{ box: [0, 0, 1.45, 2.76, 2.76, 0.02], color: "#8a7f6a", material: "cobble" },
		...merlons(0, 0, 1.45, [3, 3]),
		...roundTower(-1.4, -1.4, 0.45, 2.1),
		...roundTower(1.4, -1.4, 0.45, 2.1),
		...roundTower(-1.4, 1.4, 0.45, 2.1),
		...roundTower(1.4, 1.4, 0.45, 2.1),
		/** The keep. */
		{ box: [-0.25, -0.25, 1.4, 1.5, 1.5, 1.7], ...stone },
		...teamBand(-0.25, -0.25, 2.98, [1.5, 1.5]),
		{ box: [-0.25, -0.25, 3.1, 1.68, 1.68, 0.12], color: ASHLAR, material: "stone" },
		...merlons(-0.25, -0.25, 3.22, [1.68, 1.68]),
		{ pyramid: [-0.25, -0.25, 3.22, 1.36, 1.36, 1.15], ...slate },
		...windowOn("y", 0.5, -0.6, 2.2, 0.14, 0.34),
		...windowOn("y", 0.5, 0.1, 2.2, 0.14, 0.34),
		...windowOn("x", 0.5, -0.6, 2.2, 0.14, 0.34),
		...windowOn("x", 0.5, 0.1, 2.2, 0.14, 0.34),
		/** The gate. */
		{ box: [0, 1.5, 0, 1.1, 0.3, 1.5], color: ASHLAR, material: "stone" },
		...merlons(0, 1.5, 1.5, [1.1, 0.3]),
		...openingOn("y", 1.65, 0, 0, [0.56, 0.78], DRESSED),
		...[-0.2, -0.1, 0, 0.1, 0.2].map((x): Solid => {
			return { box: [x, 1.7, 0.08, 0.022, 0.03, 0.7], color: "#6b6f75", material: "metal" };
		}),
		...[0.22, 0.4, 0.58].map((z): Solid => {
			return { box: [0, 1.705, z, 0.54, 0.03, 0.022], color: "#6b6f75", material: "metal" };
		}),
		...hanging("y", 1.67, -0.44, 0.7, 0.6),
		...hanging("y", 1.67, 0.44, 0.7, 0.6),
		...hanging("x", 1.45, 0, 0.45, 0.7),
		...[-0.55, 0.55].map((y): Solid =>
			onWall("x", [1.43, y, 0.62], [0.07, 0.3, 0.03], { color: "#1d1712" }),
		),
		...bush(1.62, 0.5, 0.14),
		...banner(-0.25, -0.25, 4.3, 0.8),
	];
}

/** The ways a wall goes on: to the tile after it along x and along y, and to the ones before it. */
const WAYS = [
	[1, 0],
	[0, 1],
	[-1, 0],
	[0, -1],
] as const;

/** A box that reaches from the middle of a tile to its edge, one way. */
function arm(
	[wayX, wayY]: readonly [number, number],
	[thick, z, tall]: [number, number, number],
	paint: Pick<Solid, "color" | "material">,
): Solid {
	return wayX === 0
		? { box: [0, wayY * 0.25, z, thick, 0.5, tall], ...paint }
		: { box: [wayX * 0.25, 0, z, 0.5, thick, tall], ...paint };
}

/** A piece of stone wall that goes on the ways it is told, with a pillar where it turns or ends. */
function wall(ways: ReadonlyArray<readonly [number, number]>): Solid[] {
	let stone = { color: FORT, material: "stone" } as const;
	let pale = { color: ASHLAR, material: "stone" } as const;
	let solids: Solid[] = ways.flatMap((way) => [
		arm(way, [0.52, 0, 0.12], pale),
		arm(way, [0.42, 0.12, 0.72], stone),
		arm(way, [0.5, 0.84, 0.08], pale),
		...[0.14, 0.38].flatMap((far): Solid[] =>
			[-0.2, 0.2].map((side): Solid => {
				let [x, y] = way[0] === 0 ? [side, way[1] * far] : [way[0] * far, side];
				let [wide, deep] = way[0] === 0 ? [0.1, 0.13] : [0.13, 0.1];
				return { box: [x, y, 0.92, wide, deep, 0.14], ...pale };
			}),
		),
	]);
	let [one, other] = ways;
	let isStraight = ways.length === 2 && one![0] + other![0] === 0 && one![1] + other![1] === 0;
	if (isStraight) return solids;
	return [
		...solids,
		{ box: [0, 0, 0, 0.7, 0.7, 0.14], ...pale },
		{ box: [0, 0, 0.14, 0.6, 0.6, 0.96], ...stone },
		...teamBand(0, 0, 1, [0.6, 0.6]),
		{ box: [0, 0, 1.1, 0.7, 0.7, 0.09], ...pale },
		...merlons(0, 0, 1.19, [0.7, 0.7]),
	];
}

/** A piece of palisade: sharpened trunks, no two as tall, tied by a rail. */
function palisade(ways: ReadonlyArray<readonly [number, number]>): Solid[] {
	let rail = { color: "#74512f", material: "wood" } as const;
	let solids: Solid[] = stake(0, 0, 0);
	for (let [index, [x, y]] of ways.entries()) {
		for (let step = 1; step <= 3; step++) {
			solids.push(...stake(x * step * 0.143, y * step * 0.143, index * 3 + step));
		}
		for (let z of [0.24, 0.52]) {
			let side = 0.085;
			let [dx, dy] = x === 0 ? [side, 0] : [0, side];
			solids.push({ limb: [dx, dy, z, x * 0.5 + dx, y * 0.5 + dy, z, 0.02], ...rail });
		}
	}
	return solids;
}

/** A trunk in the ground with its point up. */
function stake(x: number, y: number, salt: number): Solid[] {
	let tall = 0.64 + ((salt * 5) % 7) * 0.018;
	let color = salt % 2 === 0 ? "#7d5a35" : "#6b4d30";
	return [
		{ tube: [x, y, 0, 0.076, tall], color, material: "wood" },
		{ cone: [x, y, tall, 0.076, 0.15], color: "#b08a58", material: "wood" },
	];
}

/**
 * The sixteen pieces of a wall. The number after its name adds 1, 2, 4 and 8 for each way in `WAYS`
 * that has another piece, and the bare name is a piece that stands alone.
 */
function joined(
	name: string,
	draw: (ways: ReadonlyArray<readonly [number, number]>) => Solid[],
): Record<string, Look> {
	let looks: Record<string, Look> = { [name]: { model: { solids: draw([]) } } };
	for (let mask = 1; mask < 16; mask++) {
		let ways = WAYS.filter((_, bit) => (mask & (1 << bit)) !== 0);
		looks[`${name}-${mask}`] = { model: { solids: draw(ways) } };
	}
	return looks;
}

/** Puts what is drawn along x along y instead, as a mirror over the diagonal of the ground. */
function crossed(solids: Solid[]): Solid[] {
	return solids.map((solid): Solid => {
		if ("box" in solid) {
			let [x, y, z, width, depth, height] = solid.box;
			return { ...solid, box: [y, x, z, depth, width, height] };
		}
		if ("limb" in solid) {
			let [x1, y1, z1, x2, y2, z2, radius] = solid.limb;
			return { ...solid, limb: [y1, x1, z1, y2, x2, z2, radius] };
		}
		if ("tube" in solid) {
			let [x, y, ...rest] = solid.tube;
			return { ...solid, tube: [y, x, ...rest] };
		}
		if ("cone" in solid) {
			let [x, y, ...rest] = solid.cone;
			return { ...solid, cone: [y, x, ...rest] };
		}
		return solid;
	});
}

/** A gate of stone three tiles long along x: two towers and a passage under a walk. */
function stoneGate(isOpen: boolean): Solid[] {
	let stone = { color: FORT, material: "stone" } as const;
	let pale = { color: ASHLAR, material: "stone" } as const;
	let iron = { color: "#5a5f66", material: "metal" } as const;
	let low = isOpen ? 0.86 : 0.04;
	return [
		...[-1.08, 1.08].flatMap((x): Solid[] => [
			{ box: [x, 0, 0, 0.92, 0.98, 0.16], ...pale },
			{ box: [x, 0, 0.16, 0.82, 0.88, 1.44], ...stone },
			...teamBand(x, 0, 1.48, [0.82, 0.88]),
			{ box: [x, 0, 1.6, 0.94, 1, 0.1], ...pale },
			...merlons(x, 0, 1.7, [0.94, 1]),
			{ box: [x, 0.445, 0.75, 0.07, 0.03, 0.28], color: "#1d1712" },
		]),
		{ box: [1.495, 0, 0.75, 0.03, 0.07, 0.28], color: "#1d1712" },
		{ box: [0, 0, 1.02, 1.36, 0.62, 0.36], ...stone },
		{ box: [0, 0, 1.38, 1.36, 0.72, 0.08], ...pale },
		...[-0.45, -0.15, 0.15, 0.45].flatMap((x): Solid[] => [
			{ box: [x, 0.31, 1.46, 0.15, 0.1, 0.14], ...pale },
			{ box: [x, -0.31, 1.46, 0.15, 0.1, 0.14], ...pale },
		]),
		{ box: [0, 0.335, 1.08, 0.34, 0.03, 0.26], color: "team", material: "wool" },
		...[-0.55, -0.37, -0.19, 0, 0.19, 0.37, 0.55].map((x): Solid => {
			return { box: [x, 0.12, low, 0.035, 0.035, 1.02 - low], ...iron };
		}),
		...[0.24, 0.5, 0.76]
			.filter((z) => z > low)
			.map((z): Solid => ({ box: [0, 0.12, z, 1.3, 0.04, 0.035], ...iron })),
	];
}

/** A gate in a palisade, three tiles long along x. */
function woodenGate(isOpen: boolean): Solid[] {
	let wood = { color: "#74512f", material: "wood" } as const;
	let door = { color: "#8a6239", material: "planks" } as const;
	return [
		...[-1.43, -1.287, -1.144, -1, -0.857, 0.857, 1, 1.144, 1.287, 1.43].flatMap((x, index) =>
			stake(x, 0, index),
		),
		...[-1, 1].flatMap((side): Solid[] => [
			{ limb: [side * 1.5, 0.085, 0.24, side * 0.7, 0.085, 0.24, 0.02], ...wood },
			{ limb: [side * 1.5, 0.085, 0.52, side * 0.7, 0.085, 0.52, 0.02], ...wood },
			{ box: [side * 0.68, 0, 0, 0.17, 0.17, 1.12], ...wood },
			isOpen
				? { box: [side * 0.57, 0.33, 0.05, 0.05, 0.56, 0.72], ...door }
				: { box: [side * 0.29, 0, 0.05, 0.57, 0.05, 0.72], ...door },
		]),
		...(isOpen
			? []
			: [0.18, 0.6].map((z): Solid => ({ box: [0, 0.035, z, 1.12, 0.04, 0.07], ...wood }))),
		{ box: [0, 0, 1.04, 1.7, 0.13, 0.12], ...wood },
		{ box: [0, 0.075, 0.86, 0.36, 0.025, 0.2], color: "team", material: "wool" },
	];
}

/** A platform on four posts, for whoever keeps watch. */
function outpost(): Solid[] {
	let wood = { color: "#74512f", material: "wood" } as const;
	let corners = [
		[-1, -1],
		[1, -1],
		[-1, 1],
		[1, 1],
	] as const;
	return [
		{ patch: [0, 0, 1.2, 1.2], color: "#86704a", material: "earth" },
		...corners.flatMap(([x, y]): Solid[] => [
			{ limb: [x * 0.34, y * 0.34, 0, x * 0.22, y * 0.22, 1.24, 0.034], ...wood },
			{ limb: [x * 0.26, y * 0.26, 1.24, x * 0.26, y * 0.26, 1.78, 0.026], ...wood },
		]),
		{ limb: [-0.32, 0.32, 0.2, 0.25, 0.25, 1.05, 0.02], ...wood },
		{ limb: [0.32, 0.32, 0.2, 0.25, -0.25, 1.05, 0.02], ...wood },
		{ box: [0, 0, 1.2, 0.7, 0.7, 0.06], color: "#8a6239", material: "planks" },
		{ box: [0, 0.32, 1.26, 0.66, 0.035, 0.22], color: "#80592f", material: "planks" },
		{ box: [0.32, 0, 1.26, 0.035, 0.66, 0.22], color: "#80592f", material: "planks" },
		...teamBand(0, 0, 1.18, [0.68, 0.68]),
		{ pyramid: [0, 0, 1.76, 0.86, 0.86, 0.42], color: STRAW, material: "thatch" },
		{ limb: [0.08, 0.38, 0, 0.08, 0.36, 1.22, 0.016], ...wood },
		{ limb: [-0.08, 0.38, 0, -0.08, 0.36, 1.22, 0.016], ...wood },
		...[0.15, 0.33, 0.51, 0.69, 0.87, 1.05].map((z): Solid => {
			return { limb: [-0.08, 0.38, z, 0.08, 0.38, z, 0.013], ...wood };
		}),
	];
}

/** The tower at its strongest: taller, on a wide foot, under a roof. */
function keep(): Solid[] {
	return [
		{ patch: [0, 0, 1.4, 1.4], color: "#8d7a56", material: "earth" },
		{ box: [0, 0, 0, 0.98, 0.98, 0.3], color: ASHLAR, material: "stone" },
		...squareTower(0, 0, 0.78, 2.2),
		{ pyramid: [0, 0, 2.34, 0.72, 0.72, 0.72], color: "#5d6068", material: "shingles" },
		...doorOn("y", 0.48, 0, 0.24, 0.42),
		...[1, 1.55].flatMap((z) => [
			...windowOn("y", 0.4, 0, z, 0.1, 0.26),
			...windowOn("x", 0.4, 0, z, 0.1, 0.26),
		]),
		{ limb: [0, 0, 3, 0, 0, 3.3, 0.016], color: "#e0b545", material: "gold" },
	];
}

/** Stalls and carts around an open hall, on a paved square. */
function market(): Solid[] {
	return [
		{ patch: [0, 0, 4.1, 4.1], color: "#93805a", material: "earth" },
		{ patch: [0.1, 0.2, 3.6, 3.4], color: "#a3977f", material: "cobble" },
		...framed(-1.1, -1.1, [1.3, 1.3], [0.62, 0.56]),
		...teamBand(-1.1, -1.1, 1.1, [1.34, 1.34]),
		{
			roof: [-1.1, -1.1, 1.18, 1.64, 1.7, 0.9],
			along: "y",
			gable: LIMEWASH,
			color: RED_TILE,
			material: "tiles",
		},
		...doorOn("y", -0.44, -1.1, 0.34, 0.5),
		...windowOn("x", -0.42, -1.1, 0.72, 0.2, 0.26),
		...[0.15, 1.6].flatMap((x) => [...post(x, -1.66, 0, 0.86), ...post(x, -0.54, 0, 0.86)]),
		{
			roof: [0.88, -1.1, 0.86, 1.86, 1.5, 0.6],
			along: "x",
			gable: "#80592f",
			color: RED_TILE,
			material: "tiles",
		},
		...barrel(0.5, -1.2, 0),
		...barrel(0.74, -1.3, 0),
		...barrel(0.62, -1, 0),
		...sack(1.1, -0.9, 0),
		...sack(1.3, -1, 0),
		...sack(1.2, -1.16, 0),
		...stall(-1.1, 0.6),
		...stall(0.1, 0.95),
		...stall(1.25, 0.35),
		...cart(-0.55, 1.62),
		{ box: [1.2, 1.3, 0, 0.42, 0.42, 0.2], color: "#80592f", material: "planks" },
		{ box: [1.62, 1.16, 0, 0.3, 0.3, 0.26], turn: 20, color: "#94693a", material: "planks" },
		...[0, 1, 2].map((row): Solid => {
			let color = ["#a8433f", "team", "#c9973c"][row]!;
			return {
				limb: [1.05, 1.18 + row * 0.12, 0.25, 1.36, 1.18 + row * 0.12, 0.25, 0.05],
				color,
				material: "wool",
			};
		}),
		...banner(0.42, -0.2, 0, 1.4),
	];
}

/** Two halls of stone around a court, and a dome where the stars are watched. */
function university(): Solid[] {
	let stone = { color: "#b1a68f", material: "stone" } as const;
	let pale = { color: DRESSED, material: "stone" } as const;
	let slate = { color: "#5d6068", material: "shingles" } as const;
	return [
		{ patch: [0, 0, 4.1, 4.1], color: "#7f7d4e", material: "earth" },
		{ patch: [0.7, 0.7, 2.4, 2.4], color: "#a3977f", material: "cobble" },
		{ box: [-1.15, 0.1, 0, 1.3, 3.3, 0.12], ...pale },
		{ box: [-1.15, 0.1, 0, 1.18, 3.2, 1.3], ...stone },
		{ box: [0.6, -1.15, 0, 2.5, 1.3, 0.12], ...pale },
		{ box: [0.6, -1.15, 0, 2.4, 1.18, 1.3], ...stone },
		...teamBand(-1.15, 0.1, 1.2, [1.18, 3.2]),
		...teamBand(0.6, -1.15, 1.2, [2.4, 1.18]),
		{ roof: [-1.15, 0.1, 1.3, 1.46, 3.46, 0.86], along: "y", gable: "#b1a68f", ...slate },
		{ roof: [0.6, -1.15, 1.3, 2.7, 1.46, 0.86], along: "x", gable: "#b1a68f", ...slate },
		...[0.1, 0.85, 1.4].flatMap((y) => [
			...windowOn("x", -0.55, y, 0.3, 0.2, 0.34),
			...windowOn("x", -0.55, y, 0.82, 0.2, 0.28),
		]),
		...[0.9, 1.45].flatMap((x) => [
			...windowOn("y", -0.55, x, 0.3, 0.2, 0.34),
			...windowOn("y", -0.55, x, 0.82, 0.2, 0.28),
		]),
		...windowOn("y", 1.71, -1.15, 0.5, 0.26, 0.5),
		...windowOn("x", 1.81, -1.15, 0.5, 0.26, 0.5),
		onWall("y", [-0.54, 0.25, 0], [0.56, 0.72, 0.06], pale),
		...doorOn("y", -0.52, 0.25, 0.36, 0.56),
		/** The tower of the stars, in the corner of both halls. */
		{ box: [-1.1, -1.1, 0, 1.34, 1.34, 2.05], ...stone },
		...teamBand(-1.1, -1.1, 1.92, [1.34, 1.34]),
		{ box: [-1.1, -1.1, 2.05, 1.48, 1.48, 0.1], ...pale },
		{ tube: [-1.1, -1.1, 2.15, 0.6, 0.3], ...pale },
		{ dome: [-1.1, -1.1, 2.45, 0.58], color: "#4f8a80", material: "metal" },
		{
			limb: [-1.1, -1.1, 2.7, -0.55, -0.75, 3.15, 0.06],
			end: 0.045,
			color: "#c99a3c",
			material: "gold",
		},
		/** The court. */
		{ tube: [0.8, 0.85, 0, 0.36, 0.14], ...pale },
		{ tube: [0.8, 0.85, 0.14, 0.29, 0.005], color: "#4a7388" },
		{ tube: [0.8, 0.85, 0.1, 0.07, 0.36], ...pale },
		{ ball: [0.8, 0.85, 0.5, 0.1], color: "#c99a3c", material: "gold" },
		...bush(0.2, 1.6, 0.14),
		...bush(1.6, 1.6, 0.14),
		...bush(1.6, 0.2, 0.14),
	];
}

/** A house of sailors on piles, with its pier and a crane. */
function dock(): Solid[] {
	let wood = { color: "#74512f", material: "wood" } as const;
	let deck = { color: "#8a6a45", material: "planks" } as const;
	let piles = [-1.3, -0.45, 0.4, 1.25].flatMap((x) =>
		[-1.3, -0.4, 0.4, 0.95]
			.filter((y) => y < 0.9 || Math.abs(x) > 1)
			.map((y): Solid => {
				return { limb: [x, y, 0, x, y, 0.3, 0.05], color: "#4f3a25", material: "wood" };
			}),
	);
	return [
		...piles,
		{ box: [-0.45, -0.5, 0.24, 2, 1.9, 0.07], ...deck },
		{ box: [0.95, -0.2, 0.24, 0.8, 2.5, 0.07], ...deck },
		{ box: [-0.9, 0.95, 0.24, 0.7, 1, 0.07], ...deck },
		{ box: [-0.55, -0.6, 0.31, 1.5, 1.3, 0.62], color: "#80592f", material: "planks" },
		...timbers("y", 0.06, -1.3, 0.2, 0.31, 0.62),
		...timbers("x", 0.21, -1.25, 0.05, 0.31, 0.62),
		...teamBand(-0.55, -0.6, 0.87, [1.5, 1.3]),
		{
			roof: [-0.55, -0.6, 0.93, 1.82, 1.66, 0.8],
			along: "x",
			gable: "#80592f",
			color: SHINGLE,
			material: "shingles",
		},
		onWall("y", [0.08, -0.6, 0.31], [0.4, 0.46, 0.05], { color: "#5b3b20", material: "planks" }),
		...windowOn("x", 0.22, -0.6, 0.5, 0.2, 0.22),
		/** The crane, with its load over the water. */
		{ limb: [1, 0.55, 0.3, 1, 0.55, 1.35, 0.05], ...wood },
		{ limb: [1, 0.35, 1.05, 1.05, 1.45, 1.55, 0.04], ...wood },
		{ limb: [1.05, 1.42, 1.53, 1.05, 1.42, 0.85, 0.01], color: "#c8b083" },
		{ box: [1.05, 1.42, 0.62, 0.24, 0.24, 0.22], color: "#94693a", material: "planks" },
		...barrel(0.75, -1.1, 0.31),
		...barrel(1, -1.2, 0.31),
		...barrel(-1.05, 0.7, 0.31, 0.9),
		{ box: [1.1, -0.55, 0.31, 0.3, 0.3, 0.26], color: "#94693a", material: "planks" },
		{ ball: [-0.75, 1.1, 0.36, 0.13], stretch: [1, 1, 0.5], color: "#a99a72", material: "cloth" },
		...banner(0.5, 0.6, 0.31, 1.1),
	];
}

/** A cathedral to be remembered by: two towers, a rose, a long nave and a spire. */
function wonder(): Solid[] {
	let stone = { color: "#bdb299", material: "stone" } as const;
	let pale = { color: "#cbbfa4", material: "stone" } as const;
	let lead = { color: "#55707a", material: "shingles" } as const;
	let gold = { color: "#e0b545", material: "gold" } as const;
	let glass = { color: "#5c7fae", material: "glass" } as const;
	return [
		{ patch: [0, 0, 5.2, 5.2], color: "#a3977f", material: "cobble" },
		{ box: [0, 0, 0, 4.4, 4.7, 0.12], ...pale },
		{ box: [0, -0.1, 0.12, 4, 4.2, 0.1], ...pale },
		/** The nave between its aisles. */
		{ box: [0, -0.35, 0.2, 2.9, 3.5, 1.1], ...stone },
		{ roof: [0, -0.35, 1.3, 3.1, 3.6, 0.5], along: "y", gable: "#bdb299", ...lead },
		{ box: [0, -0.35, 0.2, 1.6, 3.5, 2.2], ...stone },
		...teamBand(0, -0.35, 2.28, [1.6, 3.5]),
		{ roof: [0, -0.35, 2.4, 1.86, 3.7, 1.15], along: "y", gable: "#bdb299", ...lead },
		/** The arms of the cross. */
		{ box: [0, -0.7, 0.2, 3.9, 1.1, 2.1], ...stone },
		...teamBand(0, -0.7, 2.18, [3.9, 1.1]),
		{ roof: [0, -0.7, 2.3, 4.1, 1.36, 0.95], along: "x", gable: "#bdb299", ...lead },
		onWall("x", [1.96, -0.7, 0.75], [0.62, 1.15, 0.04], pale),
		onWall("x", [1.98, -0.7, 0.8], [0.5, 1.05, 0.04], glass),
		onWall("x", [2, -0.7, 0.8], [0.04, 1.05, 0.04], pale),
		/** Buttresses along the aisle, with a window between each two. */
		...[0.2, 0.72, 1.24].flatMap((y): Solid[] => [
			{ box: [1.55, y, 0.2, 0.3, 0.14, 1.2], ...pale },
			{ pyramid: [1.55, y, 1.4, 0.24, 0.2, 0.42], ...pale },
			{ limb: [1.5, y, 1.42, 0.8, y, 2.1, 0.045], color: "#cbbfa4", material: "rock" },
			onWall("x", [1.46, y - 0.26, 0.5], [0.2, 0.6, 0.03], glass),
			onWall("x", [0.81, y - 0.26, 1.72], [0.2, 0.42, 0.03], glass),
		]),
		/** The front, between two towers. */
		...[-1.12, 1.12].flatMap((x): Solid[] => [
			{ box: [x, 1.62, 0.12, 0.98, 0.98, 0.3], ...pale },
			{ box: [x, 1.62, 0.2, 0.86, 0.86, 3], ...stone },
			...[1.2, 2.2].map((z): Solid => ({ box: [x, 1.62, z, 0.93, 0.93, 0.07], ...pale })),
			onWall("y", [2.06, x, 0.6], [0.26, 0.5, 0.03], glass),
			onWall("y", [2.06, x, 1.4], [0.26, 0.6, 0.03], glass),
			...[-0.17, 0.17].flatMap((side) => [
				onWall("y", [2.05, x + side, 2.4], [0.17, 0.6, 0.05], { color: "#1d1712" }),
				onWall("x", [x + 0.43, 1.62 + side, 2.4], [0.17, 0.6, 0.05], { color: "#1d1712" }),
			]),
			...teamBand(x, 1.62, 3.08, [0.86, 0.86]),
			{ box: [x, 1.62, 3.2, 1, 1, 0.1], ...pale },
			{ pyramid: [x, 1.62, 3.3, 0.86, 0.86, 1.35], ...lead },
			...[-0.42, 0.42].flatMap((dx) =>
				[-0.42, 0.42].map((dy): Solid => {
					return { pyramid: [x + dx, 1.62 + dy, 3.3, 0.16, 0.16, 0.46], ...pale };
				}),
			),
			{ limb: [x, 1.62, 4.6, x, 1.62, 4.95, 0.02], ...gold },
		]),
		{ box: [0, 1.6, 0.2, 1.4, 0.6, 2.4], ...stone },
		{ roof: [0, 1.6, 2.6, 1.4, 0.7, 0.7], along: "y", gable: "#bdb299", ...lead },
		onWall("y", [1.92, 0, 0.2], [0.86, 1.02, 0.08], pale),
		onWall("y", [1.96, 0, 0.2], [0.6, 0.82, 0.05], { color: "#5b3b20", material: "planks" }),
		{ wheel: [0, 1.93, 1.85, 0.5], ...pale },
		{ wheel: [0, 1.95, 1.85, 0.41], color: "#4a6fa8", material: "glass" },
		{ wheel: [0, 1.96, 1.85, 0.24], color: "#a8433f", material: "glass" },
		{ wheel: [0, 1.97, 1.85, 0.1], ...gold },
		...hanging("y", 1.94, -0.52, 0.5, 0.7),
		...hanging("y", 1.94, 0.52, 0.5, 0.7),
		/** The spire where the arms cross. */
		{ box: [0, -0.7, 3, 0.7, 0.7, 0.75], ...stone },
		{ box: [0, -0.7, 3.75, 0.82, 0.82, 0.08], ...pale },
		{ pyramid: [0, -0.7, 3.83, 0.72, 0.72, 1.9], ...lead },
		{ limb: [0, -0.7, 5.6, 0, -0.7, 6.1, 0.024], ...gold },
		{ limb: [-0.12, -0.58, 5.92, 0.12, -0.82, 5.92, 0.024], ...gold },
	];
}

/** What villagers build. */
const BUILDINGS: Record<string, Look> = {
	house: { model: { solids: house() } },
	"town-center": { model: { solids: townCenter() } },
	mill: { model: { solids: mill() } },
	"lumber-camp": { model: { solids: lumberCamp() } },
	"mining-camp": { model: { solids: miningCamp() } },
	farm: { model: { isFlat: true, solids: farm() } },
	barracks: { model: { solids: barracks() } },
	range: { model: { solids: range() } },
	stable: { model: { solids: stable() } },
	smithy: { model: { solids: smithy() } },
	tower: { model: { solids: tower() } },
	monastery: { model: { solids: monastery() } },
	workshop: { model: { solids: workshop() } },
	castle: { model: { solids: castle() } },
	market: { model: { solids: market() } },
	university: { model: { solids: university() } },
	dock: { model: { solids: dock() } },
	wonder: { model: { solids: wonder() } },
	outpost: { model: { solids: outpost() } },
	keep: { model: { solids: keep() } },
	...joined("wall", wall),
	...joined("palisade", palisade),
	"gate-x": { model: { solids: stoneGate(false) } },
	"gate-y": { model: { solids: crossed(stoneGate(false)) } },
	"gate-x-open": { model: { solids: stoneGate(true) } },
	"gate-y-open": { model: { solids: crossed(stoneGate(true)) } },
	"palisade-gate-x": { model: { solids: woodenGate(false) } },
	"palisade-gate-y": { model: { solids: crossed(woodenGate(false)) } },
	"palisade-gate-x-open": { model: { solids: woodenGate(true) } },
	"palisade-gate-y-open": { model: { solids: crossed(woodenGate(true)) } },
};

/** Every look of the medieval game. */
export const LOOKS: Record<string, Look> = {
	...NATURE,
	...UNITS,
	...LATER,
	...SHIPS,
	...BUILDINGS,
};
