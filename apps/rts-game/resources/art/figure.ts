/**
 * Puts a figure together from solids for one moment of an animation: standing, a step of its walk or a
 * part of its blow. It faces +x, and its right hand is on the side of +y.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Material, Point, Solid, Walker } from "./look";

import { camelAt, elephantAt, jointOf } from "./beasts";

/** One moment: which animation, and how far along it is from 0 to 1. */
export interface Pose {
	action: "act" | "idle" | "walk";
	at: number;
}

const SKIN = "#d9a577";
const WOOD = "#7a5632";
const STEEL = "#ccd3da";
const DARK = "#3a404c";
const GLOW = "#8ff2ff";

/** What a color of this file is made of. */
function materialOf(color: string): Material {
	if (color === STEEL) return "metal";
	return color === WOOD ? "wood" : "plain";
}

/** A limb between two points. */
function limb(
	from: Point,
	to: Point,
	radius: number,
	color: string,
	material: Material = materialOf(color),
): Extract<Solid, { limb: unknown }> {
	return { limb: [...from, ...to, radius], color, material };
}

/** Moves every solid. */
export function lift(solids: Solid[], [dx, dy, dz]: Point): Solid[] {
	return solids.map((solid): Solid => {
		if ("limb" in solid) {
			let [x1, y1, z1, x2, y2, z2, r] = solid.limb;
			return { ...solid, limb: [x1 + dx, y1 + dy, z1 + dz, x2 + dx, y2 + dy, z2 + dz, r] };
		}
		if ("sail" in solid) {
			let moved = solid.sail.map(([x, y, z]) => [x + dx, y + dy, z + dz]);
			return { ...solid, sail: moved as typeof solid.sail };
		}
		let [[key, value]] = Object.entries(solid) as [[string, number[]]];
		let [x, y, z, ...size] = value;
		return { ...solid, [key]: [x! + dx, y! + dy, z! + dz, ...size] } as Solid;
	});
}

/** The solids of a figure in a pose. */
export function figureAt(figure: Figure, pose: Pose): Solid[] {
	return grown(fullSize(figure, pose), SIZE);
}

/** People are small beside what they build: a house has to look like they fit in it. */
const SIZE = 0.74;

/** The same, a tile tall. */
function fullSize(figure: Figure, pose: Pose): Solid[] {
	if (figure.mount === undefined) return bodyAt(figure, pose, false);
	let { draw, seat } = MOUNTS[figure.mount.kind];
	let turn = pose.at * Math.PI * 2;
	let isBouncing = pose.action === "walk" && figure.mount.kind !== "hover";
	let bounce = isBouncing ? Math.abs(Math.sin(turn)) * 0.04 : 0;
	let rider = lift(bodyAt(figure, pose, true), [seat[0], seat[1], seat[2] + bounce]);
	return [...draw(figure.mount, pose), ...rider, ...(figure.mount.tow ?? [])];
}

type Mount = NonNullable<Figure["mount"]>;

/** How each mount is drawn, and where its rider sits. */
const MOUNTS: Record<Mount["kind"], { draw: (mount: Mount, pose: Pose) => Solid[]; seat: Point }> =
	{
		horse: { draw: horseAt, seat: [-0.05, 0, 0.45] },
		camel: { draw: camelAt, seat: [-0.04, 0, 0.74] },
		elephant: { draw: elephantAt, seat: [-0.12, 0, 1.12] },
		hover: { draw: hoverBike, seat: [-0.1, 0, 0.14] },
	};

/** The measures of a body, in tiles. */
interface Build {
	hip: number;
	shoulder: number;
	/** From the middle to each shoulder. */
	broad: number;
	head: number;
	skull: number;
	thigh: number;
	shin: number;
	upperArm: number;
	forearm: number;
	/** How thick everything is. */
	thick: number;
	hand: number;
}

const BUILDS: Record<"natural" | "sturdy", Build> = {
	natural: {
		hip: 0.49,
		shoulder: 0.79,
		broad: 0.13,
		head: 0.915,
		skull: 0.072,
		thigh: 0.225,
		shin: 0.222,
		upperArm: 0.165,
		forearm: 0.16,
		thick: 1.18,
		hand: 0.035,
	},
	sturdy: {
		hip: 0.4,
		shoulder: 0.69,
		broad: 0.15,
		head: 0.86,
		skull: 0.105,
		thigh: 0.18,
		shin: 0.18,
		upperArm: 0.15,
		forearm: 0.15,
		thick: 1.4,
		hand: 0.045,
	},
};

/** Everything above the ground of a figure, or above the saddle. */
function bodyAt(figure: Figure, pose: Pose, isSeated: boolean): Solid[] {
	let { apron, beard, cape, cloth, hasMail = false, pack, skin = SKIN } = figure;
	let build = BUILDS[figure.build ?? "natural"];
	let { broad, head, hip, shoulder, skull, thick } = build;
	let shirt = hasMail ? "#8d9298" : (figure.shirt ?? cloth);
	let sleeve = hasMail ? ("mail" as const) : ("wool" as const);
	let turn = pose.at * Math.PI * 2;
	let swing = pose.action === "walk" ? Math.sin(turn) : 0;
	/** Lowest when the feet are furthest apart. */
	let bob = pose.action === "walk" && !isSeated ? -Math.abs(swing) * 0.025 : 0;
	/** A blow leans the whole trunk into it. */
	let isSwinging = pose.action === "act" && figure.held !== "bow" && figure.held !== "none";
	let bend = pose.action === "walk" ? 0.035 : 0.012;
	if (isSwinging) bend = -0.03 + pose.at * 0.13;
	let lean = bend / (head - hip);
	let drop = isSeated ? 0.27 - hip : 0;
	let up = ([x, y, z]: Point): Point => [x + lean * (z - hip), y, z + bob + drop];
	/** A height of the body between the knees at 0, the waist at 1 and the neck at 2. */
	let at = (part: number) =>
		part < 1 ? hip - 0.14 + part * 0.19 : hip + 0.05 + (part - 1) * (shoulder + 0.05 - hip - 0.05);
	let cut = (rings: Array<[number, number]>): Array<[number, number]> =>
		rings.map(([part, radius]) => [at(part) - hip, radius * (broad / 0.122)]);
	let body: Point = [0, 0, hip + bob + drop];
	let stretch: Point = [0.76, 1, 1];
	let solids = legsOf(figure, pose, isSeated, bob);
	let hem = isSeated ? 0.55 : 0;
	if (hasMail) {
		let rings = cut([
			[hem - 0.2, 0.142],
			[0.5, 0.125],
			[1, 0.1],
		]);
		solids.push({ drape: body, rings, lean, stretch, color: "#8d9298", material: "mail" });
	}
	solids.push(
		{
			drape: body,
			rings: cut([
				[figure.isRobed === true ? -1.35 : hem, figure.isRobed === true ? 0.17 : 0.15],
				[0.5, 0.128],
				[1, 0.102],
				[1.3, 0.113],
				[1.62, 0.127],
				[1.84, 0.12],
				[1.95, 0.085],
				[2.03, 0.035],
			]),
			folds: 9,
			lean,
			stretch,
			color: cloth,
			material: "wool",
		},
		{
			drape: body,
			rings: cut([
				[0.93, 0.109],
				[0.97, 0.114],
				[1.05, 0.114],
				[1.09, 0.108],
			]),
			lean,
			stretch,
			color: "#3f2a1a",
			material: "leather",
		},
		{
			box: [...up([broad * 0.6, 0.02, at(1) - 0.014]), 0.03, 0.035, 0.032],
			color: "#c9a24a",
			material: "gold",
		},
		{
			ball: [...up([0.02, broad * 0.93, at(0.8)]), 0.036],
			stretch: [1, 0.7, 1.1],
			color: "#5c3d24",
			material: "leather",
		},
		limb(up([0, 0, shoulder + 0.01]), up([0.012, 0, head - skull * 0.5]), 0.034 * thick, skin),
	);
	let { plate, trim } = figure;
	if (trim !== undefined && figure.isRobed !== true) {
		solids.push({
			drape: body,
			rings: cut([
				[hem - 0.03, 0.155],
				[hem + 0.15, 0.149],
			]),
			folds: 9,
			lean,
			stretch,
			color: trim,
			material: "wool",
		});
	}
	if (plate !== undefined) {
		let steel = { color: plate, material: "metal" } as const;
		solids.push({
			drape: body,
			rings: cut([
				[1.1, 0.116],
				[1.3, 0.124],
				[1.6, 0.14],
				[1.82, 0.13],
				[1.94, 0.09],
				[1.98, 0.05],
			]),
			lean,
			stretch: [0.82, 1, 1],
			...steel,
		});
	}
	if (figure.hasQuiver === true) {
		let [low, high] = [up([-broad * 0.85, 0.05, at(1.05)]), up([-broad * 1.05, -0.07, at(1.95)])];
		solids.push({ ...limb(low, high, 0.036, "#6b4426", "leather"), end: 0.042 });
		for (let dy of [-0.02, 0, 0.02]) {
			solids.push(
				limb(high, [high[0] - 0.015, high[1] - 0.02 + dy, high[2] + 0.075], 0.011, "#efe6d2"),
			);
		}
	}
	if (apron !== undefined) {
		solids.push({
			drape: body,
			rings: cut([
				[0.12, 0.158],
				[0.5, 0.137],
				[1, 0.112],
				[1.35, 0.122],
				[1.6, 0.134],
			]),
			arc: [0, 52],
			folds: 9,
			lean,
			stretch: [0.8, 1, 1],
			color: apron,
			material: "leather",
		});
	}
	let [headX, headY, headZ] = up([0.014, 0, head]);
	solids.push(...lift(faceOf(skin, skull, beard), [headX, headY, headZ]));
	/** Headgear is cut for a skull of this size. */
	solids.push(...lift(grown(headgear(figure), skull / 0.077), [headX, headY, headZ]));
	if (cape !== undefined) {
		let blown = pose.action === "walk" ? 0.05 : 0.015;
		solids.push({
			drape: [body[0] - 0.012, 0, body[2]],
			rings: cut([
				[-0.75, 0.175 + blown],
				[0.2, 0.158 + blown / 2],
				[1, 0.14],
				[1.7, 0.135],
				[1.93, 0.1],
			]),
			arc: [180, 78],
			folds: 11,
			lean,
			stretch: [0.95, 1, 1],
			color: cape,
			material: "wool",
		});
	}
	if (pack !== undefined) {
		solids.push({
			box: [...up([-broad - 0.03, 0, at(1.2)]), 0.1, 0.18, 0.2],
			color: pack,
			material: "leather",
		});
	}
	let hands = handsAt(figure, pose, swing);
	/** Hands are placed for the natural build. */
	let fit = shoulder - 0.755;
	let wide = broad / 0.122;
	let placed = ([x, y, z]: Point): Point => [x, y * wide, z + fit];
	hands = { right: placed(hands.right), left: placed(hands.left), pitch: hands.pitch };
	for (let side of [1, -1] as const) {
		let from = up([0, side * broad * 0.96, shoulder - 0.005]);
		let hand = up(side === 1 ? hands.right : hands.left);
		let elbow = jointOf(from, hand, [build.upperArm, build.forearm], [-0.8, side * 0.22, -0.5]);
		/** Rolled up sleeves show the skin, and mail ends in a glove. */
		let [forearm, forearmOf]: [string, Material] = [cloth, "wool"];
		if (hasMail) [forearm, forearmOf] = ["#5c3d24", "leather"];
		else if (figure.shirt !== undefined) [forearm, forearmOf] = [skin, "plain"];
		solids.push(
			{ ...limb(from, elbow, 0.043 * thick, shirt, sleeve), end: 0.037 * thick },
			{
				...limb(elbow, hand, 0.031 * thick, forearm, forearmOf),
				end: 0.024 * thick,
			},
			{ ball: [...elbow, 0.041 * thick], color: shirt, material: sleeve },
			{ ball: [...hand, build.hand], stretch: [1, 0.85, 1.05], color: skin },
		);
		if (plate !== undefined) {
			solids.push(
				{
					ball: [from[0], from[1] * 1.05, from[2] + 0.005, 0.062 * thick],
					stretch: [1, 0.95, 0.8],
					color: plate,
					material: "metal",
				},
				{
					...limb(
						[
							elbow[0] * 0.7 + hand[0] * 0.3,
							elbow[1] * 0.7 + hand[1] * 0.3,
							elbow[2] * 0.7 + hand[2] * 0.3,
						],
						[
							elbow[0] * 0.15 + hand[0] * 0.85,
							elbow[1] * 0.15 + hand[1] * 0.85,
							elbow[2] * 0.15 + hand[2] * 0.85,
						],
						0.037 * thick,
						plate,
						"metal",
					),
					end: 0.032 * thick,
				},
			);
		} else if (hasMail)
			solids.push({
				ball: [...from, 0.047 * thick],
				stretch: [1, 1, 0.9],
				color: cloth,
				material: "wool",
			});
	}
	solids.push(...lift(weaponAt(figure, pose, hands), up([0, 0, 0])));
	if (figure.shield !== undefined) {
		let [x, y, z] = up(hands.left);
		let size = 0.172 * wide;
		let ring = trim ?? figure.shield;
		solids.push(
			{
				ball: [x + 0.03, y - 0.045, z - 0.01, size],
				stretch: [0.9, 0.16, 1.12],
				color: "#c3a764",
				material: "metal",
			},
			{
				ball: [x + 0.03, y - 0.052, z - 0.01, size * 0.9],
				stretch: [0.9, 0.165, 1.12],
				color: ring,
				material: "wool",
			},
			{
				ball: [x + 0.03, y - 0.06, z - 0.01, size * 0.68],
				stretch: [0.9, 0.19, 1.12],
				color: figure.shield,
				material: "wool",
			},
			{ ball: [x + 0.03, y - 0.08, z, 0.036 * wide], color: STEEL, material: "metal" },
		);
	}
	return solids;
}

/** Makes solids around the origin bigger or smaller. */
export function grown(solids: Solid[], times: number): Solid[] {
	return solids.map((solid): Solid => {
		if ("drape" in solid) {
			let [x, y, z] = solid.drape;
			let rings = solid.rings.map(([height, radius]): [number, number] => [
				height * times,
				radius * times,
			]);
			return { ...solid, drape: [x * times, y * times, z * times], rings };
		}
		let [[key, value]] = Object.entries(solid) as [[string, number[]]];
		let bigger = { ...solid, [key]: value.map((part) => part * times) } as Solid;
		if ("end" in bigger && bigger.end !== undefined) bigger.end *= times;
		return bigger;
	});
}

/** A head without hair, looking along x. */
function faceOf(skin: string, size: number, beard: string | undefined): Solid[] {
	let solids: Solid[] = [
		{ ball: [0, 0, 0, size], stretch: [0.98, 0.86, 1.12], color: skin },
		{ ball: [size * 0.3, 0, -size * 0.55, size * 0.58], stretch: [1, 0.95, 1], color: skin },
		{
			limb: [size * 0.94, 0, size * 0.12, size * 1.1, 0, -size * 0.2, size * 0.13],
			end: size * 0.18,
			color: skin,
		},
	];
	for (let side of [1, -1]) {
		solids.push(
			{ ball: [size * 0.84, side * size * 0.34, size * 0.08, size * 0.1], color: "#3b271c" },
			{ ball: [0, side * size * 0.86, -size * 0.05, size * 0.2], color: skin },
		);
	}
	if (beard === undefined) return solids;
	solids.push(
		{
			ball: [size * 0.34, 0, -size * 0.62, size * 0.66],
			stretch: [1, 1.05, 1.05],
			color: beard,
			material: "wool",
		},
		{
			limb: [
				size * 0.92,
				size * 0.3,
				-size * 0.38,
				size * 0.92,
				-size * 0.3,
				-size * 0.38,
				size * 0.13,
			],
			color: beard,
		},
	);
	return solids;
}

/** Its legs, its robe, or its legs around a saddle. */
function legsOf(figure: Figure, { action, at }: Pose, isSeated: boolean, bob: number): Solid[] {
	let { hasMail = false, isRobed = false, legs } = figure;
	let { hip: hipZ, shin: shinLong, thick, thigh } = BUILDS[figure.build ?? "natural"];
	let boot = { color: hasMail ? "#4a3a2c" : "#46301f", material: "leather" } as const;
	if (isSeated) {
		return [1, -1].flatMap((side): Solid[] => [
			{
				...limb([0, side * 0.07, 0.28], [0.13, side * 0.17, 0.2], 0.055, legs, "wool"),
				end: 0.045,
			},
			{
				...limb([0.13, side * 0.17, 0.2], [0.07, side * 0.18, 0.02], 0.042, legs, "wool"),
				end: 0.034,
			},
			{ limb: [0.06, side * 0.18, 0, 0.15, side * 0.19, -0.01, 0.034], ...boot },
		]);
	}
	let solids: Solid[] = [];
	for (let side of [1, -1] as const) {
		let turn = at * Math.PI * 2 + (side === 1 ? 0 : Math.PI);
		let isWalking = action === "walk";
		let stance = action === "act" ? side * -0.1 : side * 0.045;
		let x = isWalking ? Math.sin(turn) * thigh * 0.8 : stance;
		let raise = isWalking ? Math.max(0, Math.cos(turn)) * 0.08 : 0;
		let hip: Point = [0, side * 0.05 * thick, hipZ + bob];
		let ankle: Point = [x, side * 0.064 * thick, 0.05 + raise];
		let knee = jointOf(hip, ankle, [thigh, shinLong], [1, side * 0.15, 0.1]);
		let tip = isWalking ? Math.max(0, Math.sin(turn)) * 0.03 : 0;
		solids.push({
			limb: [...ankle, x + 0.07, side * 0.08 * thick, ankle[2] - 0.02 + tip, 0.033 * thick],
			end: 0.027 * thick,
			...boot,
		});
		if (isRobed) continue;
		let shin: Point = [
			knee[0] * 0.65 + ankle[0] * 0.35,
			knee[1] * 0.65 + ankle[1] * 0.35,
			knee[2] * 0.65 + ankle[2] * 0.35,
		];
		solids.push(
			{ ...limb(hip, knee, 0.055 * thick, legs, "wool"), end: 0.043 * thick },
			{ ...limb(knee, ankle, 0.043 * thick, legs, "wool"), end: 0.03 * thick },
			{ limb: [...shin, ...ankle, 0.043 * thick], end: 0.035 * thick, ...boot },
			{ ball: [...shin, 0.047 * thick], stretch: [1, 1, 0.45], ...boot },
		);
		if (figure.plate !== undefined) {
			solids.push({
				...limb(
					[knee[0] + 0.012, knee[1], knee[2]],
					[ankle[0] + 0.012, ankle[1], ankle[2] + 0.03],
					0.046 * thick,
					figure.plate,
					"metal",
				),
				end: 0.036 * thick,
			});
		}
	}
	return solids;
}

/** What it wears on its head, whose middle is at the origin. */
function headgear({ hair = "#4a3020", head, headColor, plume }: Figure): Solid[] {
	let steel = { color: headColor, material: "metal" } as const;
	let locks: Solid[] = [
		{ ball: [-0.018, 0, 0.012, 0.08], stretch: [0.95, 0.95, 1.1], color: hair },
	];
	switch (head) {
		case "bare":
			return [...locks, { dome: [-0.004, 0, 0.022, 0.082], color: hair }];
		case "cap":
			return [
				...locks,
				{ dome: [-0.005, 0, 0.026, 0.087], color: headColor, material: "leather" },
				{ tube: [0, 0, 0.018, 0.09, 0.022], color: headColor, material: "leather" },
			];
		case "straw":
			return [
				...locks,
				{ tube: [0.005, 0, 0.03, 0.132, 0.014], end: 0.115, color: headColor, material: "thatch" },
				{ tube: [0, 0, 0.04, 0.086, 0.06], end: 0.064, color: headColor, material: "thatch" },
				{ tube: [0, 0, 0.044, 0.089, 0.02], color: "#6b4426" },
			];
		case "hood":
			return [
				{
					ball: [-0.025, 0, 0.012, 0.094],
					stretch: [1, 0.95, 1.1],
					color: headColor,
					material: "cloth",
				},
				{
					limb: [-0.06, 0, 0.05, -0.13, 0, -0.01, 0.045],
					end: 0.015,
					color: headColor,
					material: "cloth",
				},
				{ tube: [-0.01, 0, -0.17, 0.13, 0.1], end: 0.07, color: headColor, material: "cloth" },
			];
		case "nasal":
			return [
				{
					ball: [-0.022, 0, -0.012, 0.088],
					stretch: [0.95, 0.98, 1.1],
					color: "#8d9298",
					material: "mail",
				},
				{ dome: [0, 0, 0.012, 0.09], stretch: [1, 0.94, 1.3], ...steel },
				{
					tube: [0, 0, 0.004, 0.094, 0.018],
					stretch: [1, 0.95, 1],
					color: "#8b8272",
					material: "metal",
				},
				{ box: [0.092, 0, -0.05, 0.014, 0.018, 0.065], ...steel },
				...(plume === undefined
					? []
					: [0, 1, 2, 3].map((step): Solid => ({
							ball: [0.035 - step * 0.04, 0, 0.145 - step * step * 0.011, 0.036],
							stretch: [1, 0.55, 1.15],
							color: plume,
							material: "wool",
						}))),
			];
		case "crown":
			return [
				...locks,
				{ tube: [0, 0, 0.03, 0.088, 0.05], color: headColor, material: "gold" },
				...[0, 1, 2, 3, 4, 5].map((step): Solid => {
					let angle = (step / 6) * Math.PI * 2;
					return {
						cone: [Math.cos(angle) * 0.076, Math.sin(angle) * 0.076, 0.075, 0.024, 0.055],
						color: headColor,
						material: "gold",
					};
				}),
			];
		case "turban":
			return [
				{
					ball: [-0.012, 0, 0.04, 0.098],
					stretch: [1, 1, 0.82],
					color: headColor,
					material: "wool",
				},
				{ tube: [0, 0, 0.004, 0.096, 0.035], color: headColor, material: "wool" },
				{ cone: [0, 0, 0.1, 0.035, 0.07], color: "#c9ced4", material: "metal" },
			];
		case "brim":
			return [
				{ ball: [-0.022, 0, -0.012, 0.086], color: "#6a5a42", material: "leather" },
				{ tube: [0, 0, 0.03, 0.128, 0.018], end: 0.09, ...steel },
				{ dome: [0, 0, 0.042, 0.088], stretch: [1, 0.95, 1.05], ...steel },
			];
		case "helm":
			return [
				{ ball: [-0.004, 0, 0.012, 0.09], stretch: [1, 0.94, 1.12], ...steel },
				{ box: [0.08, 0, -0.012, 0.02, 0.11, 0.02], color: DARK },
			];
		case "horns":
			return [
				...locks,
				{ ball: [0.04, 0, -0.06, 0.055], stretch: [0.8, 1, 1.3], color: hair },
				{ dome: [0, 0, 0.018, 0.09], ...steel },
				{ ...limb([0, 0.08, 0.05], [0.01, 0.15, 0.14], 0.022, "#efe6cf"), end: 0.006 },
				{ ...limb([0, -0.08, 0.05], [0.01, -0.15, 0.14], 0.022, "#efe6cf"), end: 0.006 },
			];
		case "visor":
			return [
				{ ball: [-0.008, 0, 0.012, 0.1], ...steel },
				{ box: [0.075, 0, -0.03, 0.04, 0.13, 0.055], color: "#2f6d8a", material: "metal" },
			];
		case "robot":
			return [
				{ box: [0, 0, -0.08, 0.17, 0.16, 0.17], ...steel },
				{ box: [0.088, 0, -0.01, 0.015, 0.11, 0.04], color: "#ff7a5c" },
				limb([0, 0, 0.08], [0, 0, 0.19], 0.012, STEEL),
			];
	}
}

/** Where the hands are, and which way what it holds points, in radians above the horizon. */
interface Hands {
	right: Point;
	left: Point;
	pitch: number;
}

/** The arms of a pose. */
function handsAt({ held }: Figure, { action, at }: Pose, swing: number): Hands {
	let isActing = action === "act";
	if (held === "bow") {
		let pull = isActing && at < 0.7 ? 0.04 - at * 0.12 : 0.13;
		return {
			left: isActing ? [0.27, -0.05, 0.76] : [0.13 + swing * 0.08, -0.17, 0.5],
			right: isActing ? [pull, 0.05, 0.78] : [0.06 - swing * 0.12, 0.155, 0.49],
			pitch: 0,
		};
	}
	if (held === "keg") return { right: [0.19, 0.09, 0.56], left: [0.19, -0.09, 0.56], pitch: 0 };
	if (held === "rifle" || held === "launcher" || held === "crossbow" || held === "gun") {
		let kick = isActing && at < 0.4 ? -0.04 : 0;
		let height = isActing ? 0.74 : 0.6;
		return {
			right: [0.1 + kick, 0.1, height],
			left: [0.24 + kick, -0.02, height + 0.02],
			pitch: isActing ? 0 : 0.25,
		};
	}
	if (held === "lance") {
		let thrust = isActing ? Math.sin(at * Math.PI) * 0.16 : 0;
		return {
			right: [0.06 + thrust, 0.17, 0.56],
			left: [0.14, -0.16, 0.56],
			pitch: isActing ? 0 : 1.15,
		};
	}
	if (held === "pike" || held === "halberd") {
		let thrust = isActing ? Math.sin(at * Math.PI) * 0.18 : 0;
		return {
			right: [0.02 + thrust, 0.14, 0.58],
			left: isActing ? [0.24 + thrust, 0.06, 0.62] : [0.05, -0.15, 0.5],
			pitch: isActing ? 0.1 : 1.48,
		};
	}
	if (held === "spear") {
		let thrust = isActing ? Math.sin(at * Math.PI) * 0.2 : 0;
		return {
			right: [0.08 + thrust, 0.17, 0.6],
			left: [0.14, -0.16, 0.56],
			pitch: isActing ? 0.06 : 1.42,
		};
	}
	if (!isActing) {
		return {
			right: [0.1 - swing * 0.12, 0.155, 0.52],
			left: [0.035 + swing * 0.13, -0.15, 0.47],
			pitch: held === "tool" || held === "axe" ? 1.9 : 0.8,
		};
	}
	/** Raised over the shoulder first, down in front at the end. */
	let pitch = 2.3 - at * 2.7;
	let isTwoHanded = held === "tool" || held === "axe" || held === "greatsword";
	let right: Point = [0.09 + Math.cos(pitch) * 0.13, 0.1, 0.72 + Math.sin(pitch) * 0.16];
	return {
		right,
		left: isTwoHanded
			? [right[0] - Math.cos(pitch) * 0.09, 0.03, right[2] - Math.sin(pitch) * 0.09]
			: [0.13, -0.17, 0.6],
		pitch,
	};
}

/** What it holds, from its right hand. */
function weaponAt({ held }: Figure, { action, at }: Pose, { left, pitch, right }: Hands): Solid[] {
	let along = (length: number, from: Point = right): Point => [
		from[0] + Math.cos(pitch) * length,
		from[1],
		from[2] + Math.sin(pitch) * length,
	];
	/** The same, and to one side of the line it points along. */
	let across = (length: number, side: number): Point => {
		let [x, y, z] = along(length);
		return [x + Math.sin(pitch) * side, y, z - Math.cos(pitch) * side];
	};
	switch (held) {
		case "none":
			return [];
		case "sword":
			return [
				{ ...limb(along(0.03), along(0.46), 0.025, "#eef2f5", "metal"), end: 0.011 },
				{ ball: [...along(-0.06), 0.022], color: "#c9a24a", material: "gold" },
				limb(
					[along(0.05)[0], right[1] - 0.06, along(0.05)[2]],
					[along(0.05)[0], right[1] + 0.06, along(0.05)[2]],
					0.018,
					WOOD,
				),
			];
		case "greatsword":
			return [
				{ ...limb(along(0.05), along(0.68), 0.03, "#eef2f5", "metal"), end: 0.012 },
				limb(along(-0.14), along(0.04), 0.018, "#4a3020"),
				{ ball: [...along(-0.16), 0.026], color: "#c9a24a", material: "gold" },
				limb(
					[along(0.06)[0], right[1] - 0.1, along(0.06)[2]],
					[along(0.06)[0], right[1] + 0.1, along(0.06)[2]],
					0.018,
					"#c9a24a",
					"gold",
				),
			];
		case "pike":
			return [
				limb(along(-0.52), along(0.86), 0.017, WOOD),
				{ ...limb(along(0.84), along(1.02), 0.03, STEEL), end: 0.006 },
				{ box: [...along(0.76), 0.02, 0.09, 0.09], color: "team", material: "wool" },
			];
		case "halberd":
			return [
				limb(along(-0.52), along(0.62), 0.018, WOOD),
				{ ...limb(along(0.6), along(0.86), 0.024, STEEL), end: 0.005 },
				{
					ball: [...across(0.58, -0.075), 0.085],
					stretch: [0.95, 0.2, 1.2],
					color: "#d5dbe0",
					material: "metal",
				},
				{ ...limb(along(0.58), across(0.55, 0.13), 0.024, STEEL), end: 0.006 },
			];
		case "lance":
			return [
				{ ...limb(along(-0.26), along(0.95), 0.03, "#ece6d6", "wood"), end: 0.016 },
				limb(along(0.12), along(0.4), 0.033, "team", "wool"),
				{ ...limb(along(0.95), along(1.05), 0.024, STEEL), end: 0.005 },
				{ ...limb(along(0.02), along(0.08), 0.06, STEEL), end: 0.03 },
			];
		case "crossbow": {
			let [tip, back] = [along(0.3), along(-0.14)];
			let isDrawn = action !== "act" || at < 0.4;
			let nut = isDrawn ? along(0.08) : along(0.24);
			return [
				limb(back, tip, 0.026, WOOD),
				...[1, -1].flatMap((side): Solid[] => {
					let end: Point = [along(0.2)[0], right[1] + side * 0.24, along(0.2)[2]];
					return [
						{ ...limb(tip, end, 0.02, "#8a9198", "metal"), end: 0.012 },
						limb(end, nut, 0.006, "#d8cba8"),
					];
				}),
				...(isDrawn ? [limb(nut, along(0.36), 0.011, "#efe6cf")] : []),
			];
		}
		case "gun":
			return [
				limb(along(-0.2), along(0.12), 0.026, WOOD),
				{ ...limb(along(0.1), along(0.42), 0.034, "#7d6a45", "metal"), end: 0.042 },
				limb(along(0.22), along(0.25), 0.045, "#4b4640", "metal"),
				...(action === "act" && at < 0.4
					? ([
							{ ball: [...along(0.5), 0.07], color: "#ffcf66", material: "glow" },
							{ ball: [...along(0.62), 0.1], color: "#d8d4cb", material: "cloth" },
							{ ball: [...along(0.76), 0.07], color: "#c4c0b8", material: "cloth" },
						] satisfies Solid[])
					: []),
			];
		case "keg": {
			let wood = { color: "#8a6239", material: "planks" } as const;
			let hoop = { color: "#4b4640", material: "metal" } as const;
			let isLit = action === "act";
			return [
				{ tube: [0.25, 0, 0.44, 0.095, 0.13], end: 0.115, ...wood },
				{ tube: [0.25, 0, 0.57, 0.115, 0.13], end: 0.095, ...wood },
				{ tube: [0.25, 0, 0.49, 0.112, 0.025], ...hoop },
				{ tube: [0.25, 0, 0.63, 0.112, 0.025], ...hoop },
				limb([0.25, 0, 0.7], [0.27, 0.02, 0.77], 0.01, "#e4d8b8"),
				{
					ball: [0.27, 0.02, 0.78, isLit ? 0.05 : 0.02],
					color: "#ffb040",
					material: "glow",
				},
			];
		}
		case "blade":
			return [
				limb(along(-0.05), along(0.06), 0.028, STEEL),
				limb(along(0.07), along(0.5), 0.034, GLOW),
				limb(along(0.09), along(0.48), 0.014, "#ffffff"),
			];
		case "spear":
			return [
				limb(along(-0.3), along(0.5), 0.018, WOOD),
				limb(along(0.5), along(0.62), 0.028, STEEL),
			];
		case "staff":
			return [
				limb(along(-0.3), along(0.4), 0.02, WOOD),
				{ ball: [...along(0.44), 0.055], color: "#f0cf5a" },
			];
		case "tool":
			return [
				limb(along(-0.1), along(0.3), 0.017, WOOD),
				/** The head of a pick, bent across its handle. */
				{ ...limb(along(0.29), across(0.27, 0.13), 0.022, STEEL), end: 0.007 },
				{ ...limb(along(0.29), across(0.27, -0.11), 0.022, STEEL), end: 0.01 },
			];
		case "axe":
			return [
				limb(along(-0.1), along(0.34), 0.018, WOOD),
				{
					ball: [...across(0.29, -0.06), 0.07],
					stretch: [0.95, 0.2, 1.15],
					color: "#d5dbe0",
					material: "metal",
				},
				limb(across(0.29, 0.03), along(0.29), 0.024, STEEL),
			];
		case "bow": {
			let [x, y, z] = left;
			let isDrawn = action === "act" && at < 0.7;
			let middle: Point = [x, y, z];
			return [
				limb([x - 0.08, y, z + 0.27], [x + 0.02, y, z + 0.13], 0.018, WOOD),
				limb([x + 0.02, y, z + 0.13], [x + 0.02, y, z - 0.13], 0.02, WOOD),
				limb([x + 0.02, y, z - 0.13], [x - 0.08, y, z - 0.27], 0.018, WOOD),
				limb([x - 0.08, y, z + 0.27], isDrawn ? right : [x - 0.08, y, z], 0.006, "#d8cba8"),
				limb([x - 0.08, y, z - 0.27], isDrawn ? right : [x - 0.08, y, z], 0.006, "#d8cba8"),
				...(isDrawn ? [limb(right, [x + 0.12, y, z], 0.011, "#efe6cf")] : []),
				{ ball: [...middle, 0.03], color: WOOD },
			];
		}
		case "rifle":
			return [
				limb(along(-0.1), along(0.42), 0.032, DARK),
				limb(along(0.1), along(0.22), 0.045, STEEL),
				...(action === "act" && at < 0.4
					? [{ ball: [...along(0.5), 0.06], color: GLOW } as Solid]
					: []),
			];
		case "launcher":
			return [
				limb(
					along(-0.24, [right[0], right[1], right[2] + 0.08]),
					along(0.34, [right[0], right[1], right[2] + 0.08]),
					0.065,
					"#6c7685",
				),
				limb(
					along(0.3, [right[0], right[1], right[2] + 0.08]),
					along(0.38, [right[0], right[1], right[2] + 0.08]),
					0.075,
					DARK,
				),
			];
	}
}

/** A horse, galloping when it walks. */
function horseAt(
	{ cloth = "#6b3f2a", color, isBarded = false, mane = "#2a1f18" }: NonNullable<Figure["mount"]>,
	{ action, at }: Pose,
): Solid[] {
	let turn = at * Math.PI * 2;
	let isMoving = action === "walk";
	let up = isMoving ? Math.abs(Math.sin(turn)) * 0.04 : 0;
	/** The neck goes down as the body goes up. */
	let nod = isMoving ? Math.sin(turn) * 0.025 : 0;
	let coat = { color, material: "plain" } as const;
	let strap = { color: "#3f2a1a", material: "leather" } as const;
	let solids: Solid[] = [
		{ ball: [-0.03, 0, 0.56 + up, 0.15], stretch: [1.75, 0.92, 1], ...coat },
		{ ball: [0.21, 0, 0.58 + up, 0.145], stretch: [1, 0.86, 1.12], ...coat },
		{ ball: [-0.26, 0, 0.59 + up, 0.16], stretch: [1.02, 0.92, 1.02], ...coat },
		{ limb: [0.26, 0, 0.65 + up, 0.45, 0, 0.93 + up - nod, 0.105], end: 0.066, ...coat },
		{ limb: [0.45, 0, 0.955 + up - nod, 0.63, 0, 0.8 + up - nod * 1.6, 0.066], end: 0.04, ...coat },
		{ ball: [0.645, 0, 0.79 + up - nod * 1.6, 0.042], color: "#5a463a" },
		{ limb: [0.16, 0, 0.72 + up, 0.4, 0, 1.0 + up - nod, 0.03], color: mane, material: "wool" },
		{ limb: [0.1, 0, 0.7 + up, 0.31, 0, 0.93 + up - nod, 0.026], color: mane, material: "wool" },
		{
			limb: [0.44, 0, 1.01 + up - nod, 0.53, 0, 0.95 + up - nod, 0.024],
			color: mane,
			material: "wool",
		},
		{
			limb: [-0.4, 0, 0.64 + up, -0.49, 0, 0.5 + up, 0.035],
			end: 0.048,
			color: mane,
			material: "wool",
		},
		{
			limb: [-0.49, 0, 0.5 + up, -0.5 - (isMoving ? 0.08 : 0), 0, 0.24 + up, 0.048],
			end: 0.014,
			color: mane,
			material: "wool",
		},
		{ limb: [0.52, 0.05, 0.93 + up - nod, 0.56, -0.05, 0.86 + up - nod, 0.014], ...strap },
		{
			limb: [0.6, 0.045, 0.86 + up - nod * 1.4, 0.6, -0.045, 0.86 + up - nod * 1.4, 0.013],
			...strap,
		},
	];
	for (let side of [1, -1]) {
		solids.push(
			{
				limb: [0.43, side * 0.035, 1 + up - nod, 0.43, side * 0.045, 1.07 + up - nod, 0.02],
				end: 0.005,
				...coat,
			},
			{ ball: [0.52, side * 0.048, 0.92 + up - nod, 0.013], color: "#1c1410" },
			{
				limb: [0.6, side * 0.045, 0.82 + up - nod * 1.4, 0.16, side * 0.1, 0.8 + up, 0.009],
				...strap,
			},
		);
	}
	/** Fore legs bend at the knee and hind legs at the hock, each pair half a round from the other. */
	for (let [x, side, phase] of [
		[0.21, 1, 0],
		[0.21, -1, 0.7],
		[-0.27, 1, 2.9],
		[-0.27, -1, 3.6],
	] as const) {
		let isHind = x < 0;
		let round = turn + phase;
		let hip: Point = [x, side * 0.085, 0.5 + up];
		let reach = isMoving ? Math.sin(round) * 0.2 : side * (isHind ? -0.02 : 0.015);
		let hoof: Point = [
			x + reach,
			side * 0.085,
			0.05 + (isMoving ? Math.max(0, Math.cos(round)) * 0.13 : 0),
		];
		let knee = jointOf(hip, hoof, [0.24, 0.235], isHind ? [-1, 0, 0] : [1, 0, 0]);
		solids.push(
			{ limb: [...hip, ...knee, isHind ? 0.078 : 0.06], end: 0.036, ...coat },
			{ limb: [...knee, ...hoof, 0.034], end: 0.024, ...coat },
			{
				limb: [hoof[0], hoof[1], hoof[2] - 0.005, hoof[0] + 0.022, hoof[1], hoof[2] - 0.022, 0.032],
				color: "#2a211b",
			},
		);
	}
	let blanket = { color: cloth, material: "wool" } as const;
	if (isBarded) {
		solids.push(
			{
				drape: [-0.03, 0, 0.72 + up],
				rings: [
					[-0.4, 0.192],
					[-0.2, 0.182],
					[-0.06, 0.158],
					[0.01, 0.09],
					[0.02, 0.01],
				],
				folds: 16,
				stretch: [2.15, 0.98, 1],
				...blanket,
			},
			{
				drape: [-0.03, 0, 0.72 + up],
				rings: [
					[-0.43, 0.195],
					[-0.36, 0.193],
				],
				folds: 16,
				stretch: [2.16, 0.99, 1],
				color: "#ece6d6",
				material: "wool",
			},
			{ limb: [0.27, 0, 0.67 + up, 0.42, 0, 0.88 + up - nod, 0.115], end: 0.078, ...blanket },
			{
				limb: [0.49, 0, 0.95 + up - nod, 0.6, 0, 0.85 + up - nod * 1.4, 0.068],
				end: 0.048,
				color: "#c9d0d6",
				material: "metal",
			},
		);
	} else {
		solids.push(
			{ ball: [-0.05, 0, 0.575 + up, 0.16], stretch: [0.92, 0.95, 1], ...blanket },
			{ limb: [0.33, 0.09, 0.66 + up, 0.33, -0.09, 0.66 + up, 0.03], ...blanket },
		);
	}
	solids.push(
		{ ball: [-0.05, 0, 0.7 + up, 0.09], stretch: [1.3, 0.95, 0.5], ...strap },
		{ ball: [-0.17, 0, 0.75 + up, 0.045], stretch: [0.6, 1.5, 1], ...strap },
	);
	return solids;
}

/** A floating bike. */
function hoverBike({ cloth, color }: NonNullable<Figure["mount"]>): Solid[] {
	return [
		limb([-0.4, 0, 0.24], [0.44, 0, 0.22], 0.1, color),
		{ box: [-0.12, 0, 0.26, 0.4, 0.2, 0.1], color: cloth ?? color },
		limb([0.36, 0, 0.28], [0.26, 0, 0.5], 0.025, DARK),
		limb([0.26, 0.14, 0.5], [0.26, -0.14, 0.5], 0.022, DARK),
		{ ball: [-0.46, 0, 0.24, 0.08], color: GLOW },
	];
}

/** A machine on legs in a pose, its hull rocking with each step. */
export function walkerAt(
	{ color, height, legs, solids, spread }: Walker,
	{ action, at }: Pose,
): Solid[] {
	let turn = at * Math.PI * 2;
	let rock = action === "walk" ? Math.abs(Math.sin(turn)) * 0.05 : 0;
	let kick = action === "act" ? -0.06 : 0;
	let parts: Solid[] = [];
	for (let index = 0; index < legs; index++) {
		let side = index % 2 === 0 ? 1 : -1;
		let row = legs <= 2 ? 0 : (Math.floor(index / 2) - (legs / 2 - 1) / 2) * 0.5;
		let phase = Math.sin(turn + (side > 0 ? 0 : Math.PI) + row);
		let stride = action === "walk" ? phase * 0.2 : 0;
		let foot: Point = [
			row + stride,
			side * spread * 1.2,
			0.05 + (action === "walk" ? Math.max(0, phase) * 0.08 : 0),
		];
		let knee: Point = [row - 0.14 + stride / 2, side * spread * 1.15, height * 0.55];
		parts.push(
			limb([row, side * spread, height + rock], knee, 0.075, color),
			limb(knee, foot, 0.06, color),
			{ box: [foot[0] + 0.05, foot[1], foot[2] - 0.05, 0.3, 0.18, 0.08], color },
		);
	}
	return [...parts, ...lift(solids, [kick, 0, height + rock])];
}
