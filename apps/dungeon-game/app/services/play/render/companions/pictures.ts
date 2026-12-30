/**
 * The pictures of the companions in a fight, painted the first time each one is hired and kept for the page.
 * Until they are ready the companion shows as they look in town.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";

import type { Walker } from "~/app/services/game/allies/state";
import type { CompanionStyle, Helper } from "~/app/services/game/companions/cast";
import type { GuildmateId } from "~/app/services/game/guildmates/cast";
import type { Gear, HeldItem, Material, WeaponItem, WeaponKind } from "~/app/services/game/types";
import type { View } from "~/resources/art/hero";
import type { HoundDrawing, HoundPose } from "~/resources/art/hounds";
import type { EscortedFrames, FighterFrames } from "~/resources/art/people";
import type { Grid, Palette, Picture } from "~/resources/art/sprite";

import { COMPANIONS } from "~/app/services/game/companions/cast";
import { breathe } from "~/resources/art/breathe";
import { BONE_HOUND, SHEEPDOG } from "~/resources/art/hounds";
import { AXE_IN_HAND, escortedFrames, fighterFrames, personPalette } from "~/resources/art/people";
import { drawGrid, enlarge } from "~/resources/art/sprite";
import { FIST, METAL_COLORS } from "~/resources/art/weapons";

/** Every pose of a companion, ready to draw. */
type Poses = {
	readonly [Pose in keyof FighterFrames]: Record<keyof FighterFrames[Pose], Picture[]>;
};

/** What a companion is drawn with: their poses, a closed hand, and the axe of whoever has one. */
export interface CompanionPictures {
	poses: Poses;
	fist: Picture;
	axe: Picture;
}

/** The pictures of each companion, or null while they are being painted. */
const PICTURES = new Map<GuildmateId, CompanionPictures | null>();

/** Paints a grid of the companions' art, which is known to be well formed. */
async function paint(grid: Grid, palette: Palette): Promise<Picture> {
	await breathe();
	return unwrap(await drawGrid(enlarge(grid), palette));
}

/** Paints every frame of some poses, from each side. */
async function paintPoses(
	frames: FighterFrames | EscortedFrames,
	palette: Palette,
): Promise<Record<string, Record<string, Picture[]>>> {
	let poses = Object.entries(frames).map(
		async ([pose, views]: [string, Record<string, Grid[]>]) => {
			let sides = Object.entries(views).map(async ([view, grids]) => [
				view,
				await Promise.all(grids.map((grid) => paint(grid, palette))),
			]);
			return [pose, Object.fromEntries(await Promise.all(sides))];
		},
	);
	return Object.fromEntries(await Promise.all(poses));
}

/** Paints all a companion is drawn with. */
async function paintAll(who: GuildmateId): Promise<CompanionPictures> {
	let palette = personPalette(who);
	return {
		poses: (await paintPoses(fighterFrames(who), palette)) as Poses,
		fist: await paint(FIST, palette),
		axe: await paint(AXE_IN_HAND, { ...METAL_COLORS.steel, k: "#b07840", o: "#28222c" }),
	};
}

/** The pictures of each dog, or null while they are being painted. */
const HOUNDS = new Map<Dog, HoundPictures | null>();

/** Every pose of a dog, ready to draw. */
type HoundPictures = Readonly<Record<View, Readonly<Record<HoundPose, Picture>>>>;

/** The helpers that are dogs. */
type Dog = Exclude<Helper, "raven">;

/** How each dog looks. */
const HOUND_DRAWINGS = {
	hound: SHEEPDOG,
	"bone-hound": BONE_HOUND,
} as const satisfies Record<Dog, HoundDrawing>;

/** Paints every pose of a dog. */
async function paintHound({ frames, palette }: HoundDrawing): Promise<HoundPictures> {
	let views = Object.entries(frames).map(async ([view, poses]) => {
		let painted = Object.entries(poses).map(async ([pose, grid]) => [
			pose,
			await paint(grid, palette),
		]);
		return [view, Object.fromEntries(await Promise.all(painted))];
	});
	return Object.fromEntries(await Promise.all(views)) as HoundPictures;
}

/** The pictures of a dog, or null until they are painted, which the first call begins. */
export function houndOf(kind: Dog): HoundPictures | null {
	let known = HOUNDS.get(kind);
	if (known !== undefined) return known;
	HOUNDS.set(kind, null);
	void paintHound(HOUND_DRAWINGS[kind]).then((pictures) => HOUNDS.set(kind, pictures));
	return null;
}

/** The pictures of a companion, or null until they are painted, which the first call begins. */
export function picturesOf(who: GuildmateId): CompanionPictures | null {
	let known = PICTURES.get(who);
	if (known !== undefined) return known;
	PICTURES.set(who, null);
	void paintAll(who).then((pictures) => PICTURES.set(who, pictures));
	return null;
}

/** A neighbor being taken to a floor, ready to draw in every pose. */
export type EscortedPictures = Readonly<
	Record<keyof EscortedFrames, Readonly<Record<View, Picture[]>>>
>;

/** The pictures of whoever is walked somewhere, or null while they are being painted. */
const NEIGHBORS = new Map<Walker, EscortedPictures | null>();

/** The pictures of somebody walked somewhere, or null until they are painted, which the first call begins. */
export function escortedPicturesOf(who: Walker): EscortedPictures | null {
	let known = NEIGHBORS.get(who);
	if (known !== undefined) return known;
	NEIGHBORS.set(who, null);
	void paintPoses(escortedFrames(who), personPalette(who)).then((pictures) =>
		NEIGHBORS.set(who, pictures as EscortedPictures),
	);
	return null;
}

/** The material of what each companion holds: wood for what channels magic, steel for the rest. */
function materialOf({ way }: CompanionStyle): Material {
	return way === "mage" || way === "caller" || way === "archer" ? "wood" : "steel";
}

/** Something plain for a hand of a companion. */
function heldItem(
	material: Material,
	part: Pick<WeaponItem, "type" | "weapon"> | { type: "shield" },
) {
	return { ...part, material, wear: 0, rarity: "common", bonuses: [] } as unknown as HeldItem;
}

/** What each companion holds, as the drawings of the character read it. */
const HELD = new Map<GuildmateId, Gear>();

/** The gear a companion is drawn with. An axe takes the place of a short sword, which is held the same way. */
export function gearOf(who: GuildmateId): Gear {
	let known = HELD.get(who);
	if (known !== undefined) return known;
	let style = COMPANIONS[who];
	let weapon: WeaponKind = style.weapon === "axe" ? "short-sword" : style.weapon;
	let right = heldItem(materialOf(style), { type: "weapon", weapon });
	let left = null;
	if (style.offhand === "shield") left = heldItem("steel", { type: "shield" });
	if (style.offhand === "twin" && weapon !== "cestus") left = right;
	let gear = { right, left, head: null, body: null, feet: null, accessory: null };
	HELD.set(who, gear);
	return gear;
}
