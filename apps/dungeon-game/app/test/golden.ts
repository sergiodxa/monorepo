#!/usr/bin/env bun
/**
 * Prints a mark for the pixels of every drawing, so a change in how the art is made is compared with what it was: run it
 * before and after with `bun app/test/golden.ts`, and the two lists have to be the same. It takes the names of some kinds,
 * and `creatures --part 1/4` paints one of every four, so several runs share them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createHash } from "node:crypto";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";
import { Glob } from "bun";

import type { FoeSpecies } from "~/app/services/game/types";
import type { FoeCoat } from "~/resources/art/foe";
import type { Outfit } from "~/resources/art/hero";
import type { PaintedSheet } from "~/resources/art/room";
import type { Palette, Pixels } from "~/resources/art/sprite";
import type { StratumLook } from "~/resources/art/strata/paint";
import type { CreatureId } from "~/resources/art/studio/sheet";

import { DEFAULT_LOOK, HAIRSTYLES } from "~/app/services/game/look";
import { NEW_STYLES } from "~/app/services/game/world/types";
import { drawItem, ITEM_PICTURES } from "~/app/services/wiki/item-pictures";
import { drawPortrait, posturesOf } from "~/app/services/wiki/portraits";
import { BODIES, FEET, HANDS, HEADS } from "~/resources/art/attire/index";
import { CREATURES } from "~/resources/art/creatures/index";
import { DEN_LOOKS } from "~/resources/art/dens/index";
import { fightFrames, heroFrames, heroPalette } from "~/resources/art/hero";
import { paintGrid } from "~/resources/art/imprint";
import { TILE } from "~/resources/art/sketch";
import { STRATUM_IDS } from "~/resources/art/strata/index";
import { knownLook, paintStratum } from "~/resources/art/strata/paint";
import { EFFECTS } from "~/resources/art/studio/effects";
import { orderOf, paintOrder, queenOrder } from "~/resources/art/studio/orders";

/** The kinds asked for, and the part of the creatures. */
const { positionals: ASKED, values: OPTIONS } = parseArgs({
	allowPositionals: true,
	options: { part: { type: "string", default: "1/1" } },
});

/** The folder every module of art is in. */
const ART = join(import.meta.dir, "../../resources/art");

/** The name of a drawing and the mark of its pixels. */
type Marked = readonly [name: string, mark: string];

/** The mark of some bytes. */
function markOf(...parts: Array<string | Uint8ClampedArray>): string {
	let hash = createHash("sha256");
	for (let part of parts) hash.update(part);
	return hash.digest("hex").slice(0, 16);
}

/** The mark of a picture: its size and its pixels. */
function markPixels({ data, height, width }: Pixels): string {
	return markOf(`${width}x${height}`, data);
}

/** The marks of the tiles of a sheet by their names, wherever each one is on it. */
function markTiles({ pixels, places }: PaintedSheet): string {
	let { data, width } = pixels;
	let marks = places.map(([name, { x, y }]) => {
		let rows = Array.from({ length: TILE }, (_, row) => {
			let from = ((y + row) * width + x) * 4;
			return data.subarray(from, from + TILE * 4);
		});
		return markOf(name, ...rows);
	});
	return markOf(...marks);
}

/** Whether a value is an object to look inside of. */
function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

/** Whether a value is a drawing as rows of keys with their colors. */
function isDrawing(value: unknown): value is { grid: string[]; palette: Palette } {
	if (!isRecord(value) || !Array.isArray(value["grid"]) || !isRecord(value["palette"]))
		return false;
	return typeof value["grid"][0] === "string";
}

/**
 * Every drawing inside of a value by the way to it, whichever form it is written in.
 *
 * @yields The name and the mark of each one
 */
function* drawingsIn(name: string, value: unknown, seen: Set<unknown>): Generator<Marked> {
	if (!isRecord(value) || seen.has(value)) return;
	seen.add(value);
	if (value instanceof Bitmap) yield [name, markPixels(value.toImage())];
	else if (value instanceof Sprite)
		for (let frame of value.frames)
			yield [`${name}.${frame}`, markPixels(value.frame(frame).toImage())];
	else if (isDrawing(value)) yield [name, markPixels(paintGrid(value))];
	else
		for (let [key, inner] of value instanceof Map ? value : Object.entries(value))
			yield* drawingsIn(`${name}.${String(key)}`, inner, seen);
}

/**
 * Every drawing a module of art hands out as it is.
 *
 * @yields The name and the mark of each one
 */
async function* paintWritten(): AsyncGenerator<Marked> {
	let files = [...new Glob("**/*.ts").scanSync(ART)].filter(
		(file) => !file.endsWith(".test.ts") && !file.endsWith("worker.ts"),
	);
	for (let file of files.sort()) {
		let module = (await import(join(ART, file))) as Record<string, unknown>;
		for (let key of Object.keys(module).sort())
			yield* drawingsIn(`${file} ${key}`, module[key], new Set());
	}
}

/**
 * Every creature in each of its colors, and with the head of a giant.
 *
 * @yields The name and the mark of each one
 */
function* paintCreatures(): Generator<Marked> {
	let coats: FoeCoat[] = ["common", "strong", "rare", "rare-strong"];
	let [part = 1, of = 1] = OPTIONS.part.split("/").map(Number);
	let ids = Object.keys(CREATURES) as CreatureId[];
	for (let id of ids.filter((_, index) => index % of === part - 1))
		for (let isGiant of [false, true])
			for (let coat of coats) {
				let sheet = paintOrder(orderOf({ id, coat, condition: {}, isGiant }));
				let place = JSON.stringify([sheet.columns, sheet.frame]);
				yield [`${id} ${coat} ${isGiant}`, markOf(markPixels(sheet.pixels), place)];
			}
}

/**
 * Every effect, and the parts of the queen of dragons that are asked for by name.
 *
 * @yields The name and the mark of each one
 */
function* paintEffects(): Generator<Marked> {
	for (let name of EFFECTS.keys())
		yield [name, markPixels(paintOrder({ name, kind: "effect" }).pixels)];
	for (let part of [0, 1, 2, "circle"] as Parameters<typeof queenOrder>[0][])
		yield [`queen ${part}`, markPixels(paintOrder(queenOrder(part)).pixels)];
}

/** Every look a floor can have. */
function looks(): StratumLook[] {
	let plain = { isAbyss: false, colors: 0, style: null, den: null, isLair: false, isDyed: true };
	let own = STRATUM_IDS.map((stratum) => ({ ...plain, rules: [stratum, stratum], stratum }));
	let caves = { ...plain, rules: ["caves", "caves"], stratum: "caves" };
	let abyss = { ...caves, isAbyss: true };
	return [
		...own,
		...NEW_STYLES.flatMap((style) => own.map((look) => ({ ...look, style }))),
		{ ...caves, colors: 1 },
		{ ...caves, colors: 2, isDyed: false },
		...own.map(({ stratum }) => ({ ...abyss, rules: [stratum, "caves"], stratum })),
		...Object.keys(DEN_LOOKS).map((den) => ({ ...abyss, den })),
		{ ...abyss, isLair: true },
	] as unknown as StratumLook[];
}

/**
 * The sheet, the ways, the grounds and the carpet of every floor.
 *
 * @yields The name and the mark of each one
 */
async function* paintStrata(): AsyncGenerator<Marked> {
	for (let look of looks()) {
		let known = knownLook(look);
		if (known === null) continue;
		let { carpet, grounds, sheet, ways } = await paintStratum(known);
		let name = [
			...look.rules,
			look.stratum,
			look.style,
			look.den,
			look.colors,
			look.isLair,
			look.isDyed,
		];
		let pictures = Object.values(ways);
		if (grounds !== null) pictures.push(...grounds.others, grounds.path);
		if (carpet !== null) pictures.push(carpet);
		yield [name.join(" "), markOf(markTiles(sheet), ...pictures.map(markPixels))];
	}
}

/**
 * The character in every pose, with every hairstyle and with each piece that has a look.
 *
 * @yields The name and the mark of each one
 */
function* paintHeroes(): Generator<Marked> {
	let bare: Outfit = { head: null, body: "leather", feet: null };
	let outfits: Outfit[] = [
		bare,
		{ head: "iron", body: "steel", feet: "orichalcum", hands: "leather" },
		{ head: "asterion", body: "mantle", feet: "iron", hands: "gleipnir" },
		...Object.keys(HEADS).map((head) => ({ ...bare, head }) as Outfit),
		...Object.keys(BODIES).map((body) => ({ ...bare, body }) as Outfit),
		...Object.keys(FEET).map((feet) => ({ ...bare, feet }) as Outfit),
		...Object.keys(HANDS).map((hands) => ({ ...bare, hands }) as Outfit),
	];
	let worn = outfits.map((outfit) => [DEFAULT_LOOK, outfit] as const);
	let combed = HAIRSTYLES.map((hair) => [{ ...DEFAULT_LOOK, hair }, bare] as const);
	for (let [look, outfit] of [...worn, ...combed]) {
		let palette = heroPalette(look, outfit);
		let poses = Object.values({ ...heroFrames(look, outfit), ...fightFrames(look, outfit) });
		let grids = poses.flatMap((views) => Object.values(views).flat());
		let marks = grids.map((grid) => markPixels(paintGrid({ grid, palette })));
		yield [`${look.hair} ${JSON.stringify(outfit)}`, markOf(...marks)];
	}
}

/**
 * Every picture of the wiki.
 *
 * @yields The name and the mark of each one
 */
function* paintWiki(): Generator<Marked> {
	for (let name of ITEM_PICTURES) yield [name, markPixels(drawItem(name)!)];
	for (let species of Object.keys(CREATURES) as FoeSpecies[])
		for (let posture of posturesOf(species))
			yield [`${species} ${posture}`, markPixels(drawPortrait(species, posture))];
}

/** The kinds of drawings, by the name each one is asked for with. */
const KINDS: Readonly<Record<string, () => Iterable<Marked> | AsyncIterable<Marked>>> = {
	written: paintWritten,
	creatures: paintCreatures,
	effects: paintEffects,
	strata: paintStrata,
	heroes: paintHeroes,
	wiki: paintWiki,
};

for (let kind of ASKED.length > 0 ? ASKED : Object.keys(KINDS))
	for await (let [name, mark] of KINDS[kind]!()) process.stdout.write(`${kind} ${name} ${mark}\n`);
