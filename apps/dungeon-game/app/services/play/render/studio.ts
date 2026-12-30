/**
 * The studio of the page: which creatures and effects to have ready for where the character is and where
 * they may go, and how to draw one frame of each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { SpellId } from "~/app/services/game/magic/spells";
import type { Foe, FoeSpecies, Room, Vector, WeaponKind } from "~/app/services/game/types";
import type { AllyLook } from "~/resources/art/allies/look";
import type { CreatureDrawing, CreaturePose } from "~/resources/art/creatures/creature";
import type { FoeCoat } from "~/resources/art/foe";
import type { View } from "~/resources/art/hero";
import type { Picture } from "~/resources/art/sprite";
import type { Order } from "~/resources/art/studio/orders";
import type { CreatureId, CreatureLook, PieceBox } from "~/resources/art/studio/sheet";
import type { Sheet } from "~/resources/art/studio/studio";
import type { QueenPart } from "~/resources/art/tiamat/queen/pieces";

import { calledBy } from "~/app/services/game/allies/kinds/index";
import { escortedOf } from "~/app/services/game/companions/escorts";
import { styleFor } from "~/app/services/game/companions/forerunner";
import { styleOf } from "~/app/services/game/foes/adventurer";
import { isBoss } from "~/app/services/game/foes/bosses";
import { createFoe } from "~/app/services/game/foes/create";
import { isGuardian } from "~/app/services/game/foes/guardian";
import { bossPartyOf, speciesOn } from "~/app/services/game/foes/parties";
import { hasShield, phaseOf, statsOf } from "~/app/services/game/foes/state";
import { hasTrait } from "~/app/services/game/foes/traits";
import { sightingOn } from "~/app/services/game/guildmates/others/state";
import { kingOf } from "~/app/services/game/kings/kings";
import { CIRCLE } from "~/app/services/game/lords/balance";
import { circleOf } from "~/app/services/game/lords/circle";
import { lordOn } from "~/app/services/game/lords/sanctuaries";
import { weaponOf } from "~/app/services/game/risen";
import { craftOf } from "~/app/services/game/styles/crafts";
import { isHead } from "~/app/services/game/tiamat/kinds";
import { isSanctuary } from "~/app/services/game/world/geometry";
import { stratumOf } from "~/app/services/game/world/strata";
import { STRATA } from "~/app/services/game/world/types";
import { ALLY_LOOKS } from "~/resources/art/allies/index";
import { feetOf, sizeOfCreature } from "~/resources/art/creatures/creature";
import { CREATURES } from "~/resources/art/creatures/index";
import { SIZES, stepOf } from "~/resources/art/creatures/kings/slime-king";
import { coatOf } from "~/resources/art/foe";
import { KEEPER } from "~/resources/art/keeper";
import { RAISED_TINT, STATE_TINTS, STONE_TINT } from "~/resources/art/spells/marks";
import { DETAIL, snap } from "~/resources/art/sprite";
import { EFFECTS, effectsOf, FOE_EFFECTS } from "~/resources/art/studio/effects";
import { orderOf } from "~/resources/art/studio/orders";
import { placeOf } from "~/resources/art/studio/sheet";
import { Studio } from "~/resources/art/studio/studio";
import { styleCreatureOf } from "~/resources/art/styles/creatures";

import type { Cracks } from "./cracks";
import type { Brush } from "./scene";

import { escortedPicturesOf, picturesOf } from "./companions/pictures";
import { crackedSheet, glowAt } from "./cracks";

/** The sheets of the page, shared by every playthrough. */
export const STUDIO = new Studio();

/** What a figure is colored with: white for a hit, the color of a state, or that of one that rose again. */
export type Tone =
	| "flash"
	| "forged"
	| "frozen"
	| "gilded"
	| "hardened"
	| "raised"
	| "stone"
	| keyof typeof STATE_TINTS;

/** The colors a figure or what it holds takes for each tone, and how much of it. */
const TINTS: Readonly<Record<Tone, { color: string; strength: number }>> = {
	...STATE_TINTS,
	raised: RAISED_TINT,
	stone: STONE_TINT,
	flash: { color: "#ffffff", strength: 1 },
	frozen: { color: "#b8ecff", strength: 0.72 },
	gilded: { color: "#f8c440", strength: 0.78 },
	forged: { color: "#ffa040", strength: 0.62 },
	hardened: { color: "#c8583c", strength: 0.36 },
};

/** The copies of each picture in the tones it has needed. */
const TONED = new WeakMap<Picture, Map<Tone, Picture>>();

/** Whether a species is one of the creatures, whose drawings come from the studio. */
export function isCreature(species: FoeSpecies): species is CreatureId & FoeSpecies {
	return Object.hasOwn(CREATURES, species);
}

/** A picture in another tone, made the first time it is asked for. */
export function toned(picture: Picture, tone: Tone | null): Picture {
	if (tone === null) return picture;
	let copies = TONED.get(picture) ?? new Map<Tone, Picture>();
	TONED.set(picture, copies);
	let known = copies.get(tone);
	if (known !== undefined) return known;
	let { height, width } = picture;
	let copy = KEEPER.picture(width, height, (context) => {
		context.drawImage(picture, 0, 0);
		context.globalCompositeOperation = "source-atop";
		let { color, strength } = TINTS[tone];
		context.globalAlpha = strength;
		context.fillStyle = color;
		context.fillRect(0, 0, width, height);
	});
	copies.set(tone, copy);
	return copy;
}

/** Which of its drawings a foe wears: the size of a slime king, the phase of a boss, and the stratum a guardian is made of. */
function drawnPhase(foe: Foe): number {
	if (foe.slime !== undefined) return stepOf(foe.slime.size);
	return foe.stratum === undefined ? phaseOf(foe) : STRATA.indexOf(foe.stratum);
}

/** Whether a species throws a weapon that comes back, whose hands are drawn empty until it does. */
function throwsItsWeapon(species: FoeSpecies): boolean {
	return statsOf(species).moves.some((move) => move.kind === "throw" && move.comes === true);
}

/** What is left in a hand while its weapon is away: nothing for one that is thrown, and the same for the rest. */
function emptied(weapon: WeaponKind | "fists"): WeaponKind | "fists" {
	return weapon === "chakram" ? "fists" : weapon;
}

/** Whether a foe is drawn without what covers it: what its own craft says, the weapon it threw or its shield. */
function isBared(foe: Foe, isUnarmed: boolean): boolean {
	let craft = craftOf(foe.species);
	if (craft?.isBare !== undefined) return craft.isBare(foe);
	return throwsItsWeapon(foe.species) ? isUnarmed : !hasShield(foe);
}

/** What to ask the studio for to draw a foe as it is now, with its weapon in its hands or out of them. */
function lookOf(foe: Foe, god: string | null, isGiant: boolean, isUnarmed: boolean): CreatureLook {
	if (foe.risen !== undefined) {
		let condition = {
			phase: foe.risen.who,
			isBare: !hasShield(foe),
			weapon: isUnarmed ? emptied(weaponOf(foe)) : weaponOf(foe),
		};
		return { isGiant, id: "risen", coat: "common", condition };
	}
	return {
		isGiant,
		id: foe.species as CreatureId,
		coat: coatOf(foe),
		condition: {
			phase: drawnPhase(foe),
			...(foe.slime === undefined ? {} : { variant: foe.slime.variant }),
			isBare: isBared(foe, isUnarmed),
			weapon: isUnarmed ? emptied(styleOf(god).weapon) : styleOf(god).weapon,
		},
	};
}

/** Every look a species can have on a floor: a boss changes with each phase and loses its shield. */
function looksOf(species: FoeSpecies, coats: ReadonlyArray<FoeCoat>, god: string | null): Order[] {
	if (!isCreature(species)) return [];
	let styled = styleCreatureOf(species);
	let most = isBoss(species) ? 3 : (styled?.phases ?? 1);
	let phases = Array.from({ length: most }, (_, phase) => phase);
	let isCovered = statsOf(species).shield !== undefined || styled?.isBared === true;
	let isShielded = isCovered || throwsItsWeapon(species);
	let { weapon } = styleOf(god);
	let orders = coats.flatMap((coat) =>
		phases.flatMap((phase) =>
			(isShielded ? [false, true] : [true]).flatMap((isBare) =>
				[weapon, emptied(weapon)].map((held) =>
					orderOf({ id: species, coat, condition: { phase, isBare, weapon: held } }),
				),
			),
		),
	);
	return [...new Map(orders.map((order) => [order.name, order])).values()];
}

/** The orders for every size a slime king goes through from the one it has, and for the slimes it sheds. */
function meltingOf({ slime }: Foe, god: string | null): Order[] {
	if (slime === undefined) return [];
	let { size, variant } = slime;
	let steps = SIZES.map((_, phase) => phase).slice(stepOf(size));
	return [
		...steps.map((phase) =>
			orderOf({ id: "slime-king", coat: "common", condition: { phase, variant } }),
		),
		...looksOf(variant, ["common"], god),
	];
}

/** The orders for the foes of a room: as they are now, then as each may become. */
function foesIn({ foes, horde }: Room, god: string | null): Order[] {
	let now = foes
		.filter(({ species }) => isCreature(species) && !isHead(species))
		.flatMap((foe) => [false, true].map((isOut) => orderOf(lookOf(foe, god, false, isOut))));
	let changing = foes.filter(({ species }) => !isGuardian(species) && !isHead(species));
	let later = changing.flatMap((foe) =>
		foe.slime === undefined ? looksOf(foe.species, [coatOf(foe)], god) : meltingOf(foe, god),
	);
	let called = foes.flatMap((foe) => {
		if (hasTrait(foe, "call")) return [foe.species];
		let court = kingOf(foe.species)?.court;
		if (court !== undefined) return court;
		let { moves, phases = [] } = statsOf(foe.species);
		let all = [...moves, ...phases.flatMap((phase) => phase.moves)];
		return all.flatMap((move) => (move.kind === "call" ? (move.brings ?? []) : []));
	});
	let { back = [], front = [] } = horde ?? {};
	let crowd = [...front, ...back].flatMap((species) => looksOf(species, ["common", "strong"], god));
	let summoned = called.flatMap((species) => looksOf(species, ["common"], god));
	return [...now, ...later, ...summoned, ...crowd];
}

/** The orders for a floor nobody has seen yet: its species, and its boss where the stratum ends. */
function foesOn(game: Game, floor: number): Order[] {
	let { god, world } = game.progress;
	let stratum = stratumOf(game.seed, floor, world);
	let isNear = floor >= stratum.to - 1 && stratum.id !== "abyss";
	let bosses = isNear && stratum.id !== "abyss" ? bossPartyOf(stratum.id) : [];
	return [
		...speciesOn(stratum, floor).flatMap((species) => looksOf(species, ["common", "strong"], god)),
		...bosses.flatMap((species) => looksOf(species, ["common"], god)),
	];
}

/** Turns names of effects into orders. */
function effects(names: ReadonlyArray<string>): Order[] {
	return names.map((name) => ({ name, kind: "effect" }));
}

/** Gives giant heads to every creature that is asked for. */
function grown(orders: ReadonlyArray<Order>): Order[] {
	return orders.map((order) =>
		order.kind !== "creature" ? order : orderOf({ ...order.look, isGiant: true }),
	);
}

/** The sheets of the ally a spell calls, for one that is drawn as a creature. */
function alliesIn(spell: SpellId): Order[] {
	let kind = calledBy(spell);
	let look: AllyLook | null = kind === null ? null : ALLY_LOOKS[kind];
	if (look?.creature === undefined) return [];
	let { conditions = [], creature: id } = look;
	return [{}, ...conditions].map((condition) => orderOf({ id, coat: "common", condition }));
}

/** The orders for the lord a circle can call, so it is painted before anybody touches it. */
function lordIn({ floor, progress, seed }: Game, room: Room): Order[] {
	let lord = isSanctuary(room) ? lordOn(seed, floor, progress.world) : null;
	if (lord === null || circleOf(room)?.used === true) return [];
	return foesIn({ ...room, foes: [createFoe(1, lord, CIRCLE, { floor })] }, progress.god);
}

/** Where each playthrough was when its orders were last given. */
const PREPARED = new WeakMap<
	Game,
	{ room: Room; foes: number; floor: number; spells: string; isGiant: boolean }
>();

/**
 * Has painted what the character may meet, each time they change rooms, someone joins the fight, a
 * spell is learned or heads change size: first this room, then the rest of the floor, then the floors at each end of it.
 */
export function prepareCast(game: Game, isGiant: boolean): void {
	let { floor, place, progress, room } = game;
	let slots = game.magic.progress.slots;
	let hired = progress.company.hired.map(({ who }) => who);
	for (let who of hired) if (who !== "noa") picturesOf(who);
	let escorted = escortedOf(game);
	if (escorted !== null) escortedPicturesOf(escorted.mate.who);
	let other = place === "floor" ? sightingOn(progress, floor) : null;
	if (other?.kind === "fight") picturesOf(other.who);
	if (other?.kind === "hurt") escortedPicturesOf(other.who);
	let spells = [...slots.map((slot) => slot?.spell ?? ""), ...hired].join();
	let last = PREPARED.get(game);
	let isSame = last?.room === room && last.floor === floor && last.spells === spells;
	isSame &&= last?.isGiant === isGiant;
	if (isSame && (last?.foes ?? 0) >= room.foes.length) return;
	PREPARED.set(game, { room, floor, spells, isGiant, foes: room.foes.length });
	let sized = (orders: Order[]) => (isGiant ? grown(orders) : orders);
	let known = slots.flatMap((slot) => (slot === null ? [] : effectsOf(slot.spell)));
	let called = slots.flatMap((slot) => (slot === null ? [] : alliesIn(slot.spell)));
	if (called.length > 0) STUDIO.prepare(sized(called));
	if (hired.some((who) => styleFor(who, progress.god).helper === "raven")) {
		STUDIO.prepare(sized([orderOf({ id: "raven", coat: "common", condition: {} })]));
	}
	if (hired.includes("noa")) {
		STUDIO.prepare(looksOf("forerunner", ["common"], progress.god));
	}
	let chants = [...EFFECTS.keys()].filter((name) => name.startsWith("chant/"));
	if (place === "floor") {
		STUDIO.hurry(sized([...foesIn(room, progress.god), ...lordIn(game, room)]));
		STUDIO.prepare(effects(slots.some((slot) => slot !== null) ? [...known, ...chants] : []));
		STUDIO.prepare(effects([...FOE_EFFECTS, ...effectsOf(room.world?.style ?? "")]));
		STUDIO.prepare(
			sized(
				game.rooms.flatMap((other) => [...foesIn(other, progress.god), ...lordIn(game, other)]),
			),
		);
		STUDIO.prepare(sized(foesOn(game, floor + 1)));
		return;
	}
	STUDIO.prepare(effects(FOE_EFFECTS));
	for (let next of [1, ...progress.passages, ...(progress.world?.cities ?? [])]) {
		STUDIO.prepare(sized(foesOn(game, next)));
	}
	if (known.length > 0) STUDIO.prepare(effects([...known, ...chants]));
}

/** How a creature is drawn in a frame. */
export interface CreatureFrame {
	pose: CreaturePose;
	frame: number;
	size: number;
	tone: Tone | null;
	god: string | null;
	/** Whether the weapon it throws is out of its hands. */
	isUnarmed?: boolean;
	/** The cracks on a body made of something hard. */
	cracks?: Cracks | null;
}

/** The view of a figure by where it faces. */
const VIEW_OF: Readonly<Record<Foe["facing"], View>> = {
	down: "down",
	up: "up",
	left: "side",
	right: "side",
};

/** Draws one frame of a creature by its feet; one with nothing painted yet leaves only its shadow. */
export function drawCreatureAt(
	brush: Brush,
	foe: Foe,
	at: Vector,
	{ god, isUnarmed = false, ...frame }: CreatureFrame,
): void {
	drawLookAt(brush, lookOf(foe, god, brush.isGiant, isUnarmed), at, {
		...frame,
		facing: foe.facing,
	});
}

/** Draws one frame of a look by its feet, for a figure that no foe is behind of. */
export function drawLookAt(
	{ context, isGiant }: Brush,
	look: CreatureLook,
	{ x, y }: Vector,
	{
		cracks = null,
		facing,
		frame,
		pose,
		size,
		tone,
	}: Omit<CreatureFrame, "god"> & { facing: Foe["facing"] },
): void {
	let sheet = STUDIO.creature(look);
	if (sheet === null) return;
	let creature: CreatureDrawing = CREATURES[look.id];
	let { height, width } = sizeOfCreature(creature, isGiant);
	let [feetX, feetY] = feetOf(creature, isGiant);
	context.save();
	context.translate(x, y);
	context.scale(facing === "left" ? -size : size, size);
	let index = placeOf(creature, pose, VIEW_OF[facing], frame);
	let at = { x: -feetX, y: -feetY - (creature.lift ?? 0) };
	drawPiece(context, sheet, { index, tone, at, width, height });
	let over =
		cracks === null || tone === "flash" ? null : crackedSheet(cracks, sheet, creature, isGiant);
	if (cracks !== null && over !== null) {
		let piece = { index, at, width, height };
		drawPiece(context, { ...sheet, picture: over.body }, piece);
		if (over.light !== null) {
			context.globalAlpha *= glowAt(cracks.time);
			drawPiece(context, { ...sheet, picture: over.light }, piece);
		}
	}
	context.restore();
}

/** One frame of a sheet and the box it fills. */
interface Piece {
	index: number;
	tone?: Tone | null;
	at: Vector;
	width: number;
	height: number;
}

/** Draws one frame of a sheet over a box. */
function drawPiece(
	context: CanvasRenderingContext2D,
	{ columns, frame, picture }: Sheet,
	{ at, height, index, tone = null, width }: Piece,
): void {
	let [column, row] = [index % columns, Math.floor(index / columns)];
	context.drawImage(
		toned(picture, tone),
		column * frame.width,
		row * frame.height,
		frame.width,
		frame.height,
		at.x,
		at.y,
		width,
		height,
	);
}

/** Where a piece in another tone is put together, the same canvas for all of them. */
let scratch: CanvasRenderingContext2D | null = null;

/** A piece of a sheet in another tone, in the corner of a canvas the next piece takes. */
function tonedPiece({ picture }: Sheet, { height, width, x, y }: PieceBox, tone: Tone): Picture {
	if (scratch === null) {
		let canvas = document.createElement("canvas");
		KEEPER.view(canvas);
		scratch = canvas.getContext("2d")!;
	}
	let { canvas } = scratch;
	canvas.width = Math.max(canvas.width, width);
	canvas.height = Math.max(canvas.height, height);
	scratch.drawImage(picture, x, y, width, height, 0, 0, width, height);
	let { color, strength } = TINTS[tone];
	scratch.globalCompositeOperation = "source-atop";
	scratch.globalAlpha = strength;
	scratch.fillStyle = color;
	scratch.fillRect(0, 0, width, height);
	return canvas;
}

/**
 * Draws a piece of Tiamat from the place her feet are at, in the color of what it suffers. While a part of her is
 * being painted, the pieces with the same name of the one before it take its place.
 */
export function drawQueenPiece(
	{ context }: Pick<Brush, "context">,
	part: QueenPart,
	name: string,
	{ at, isMirrored = false, tone = null }: { at: Vector; isMirrored?: boolean; tone?: Tone | null },
): void {
	let sheet = STUDIO.queen(part);
	if (sheet === null) {
		if (part === 1 || part === 2) {
			drawQueenPiece({ context }, (part - 1) as QueenPart, name, { at, isMirrored, tone });
		}
		return;
	}
	let box = sheet.pieces?.[name];
	if (box === undefined) return;
	let { height, left, top, width } = box;
	let [source, x, y] =
		tone === null ? [sheet.picture, box.x, box.y] : [tonedPiece(sheet, box, tone), 0, 0];
	context.save();
	context.translate(at.x, at.y);
	if (isMirrored) context.scale(-1, 1);
	context.drawImage(source, x, y, width, height, left, top, width, height);
	context.restore();
}

/** How an effect is drawn: when it began, and how it is turned, scaled and faded. */
export interface EffectPlay {
	/** Seconds since it began. */
	time: number;
	turn?: number;
	size?: number;
	opacity?: number;
}

/** Draws an effect by its anchor, at the frame its time asks for; one that ended stays in its last. */
export function drawEffectAt(
	{ context }: Brush,
	name: string,
	{ x, y }: Vector,
	{ opacity = 1, size = 1, time, turn = 0 }: EffectPlay,
): boolean {
	let animation = EFFECTS.get(name);
	let sheet = animation === undefined ? null : STUDIO.effect(name);
	if (animation === undefined || sheet === null) return false;
	let { anchor, frames, loops, rate } = animation;
	let passed = Math.max(0, Math.floor(time * rate));
	context.save();
	context.globalAlpha = opacity;
	context.translate(snap(x), snap(y));
	if (turn !== 0) context.rotate(turn);
	if (size !== 1) context.scale(size, size);
	drawPiece(context, sheet, {
		index: loops ? passed % frames : Math.min(frames - 1, passed),
		at: { x: -anchor[0], y: -anchor[1] },
		width: sheet.frame.width / DETAIL,
		height: sheet.frame.height / DETAIL,
	});
	context.restore();
	return true;
}
