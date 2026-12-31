/**
 * The foes: their bodies with what they carry, the flames on them, and the signs that say what they are
 * about to do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

import type { Foe, Vector } from "~/app/services/game/types";
import type { Artwork, FoePictures } from "~/resources/art/artwork";
import type { Picture } from "~/resources/art/sprite";

import { NOTICE_TIME, TRAITS } from "~/app/services/game/balance";
import { FACINGS } from "~/app/services/game/combat";
import { isGuarding, isTired, signalOf } from "~/app/services/game/foes";
import { isBoss } from "~/app/services/game/foes/bosses";
import { moveOf } from "~/app/services/game/foes/state";
import { isStone } from "~/app/services/game/foes/stone";
import { huntOf } from "~/app/services/game/life/living";
import { furyOf } from "~/app/services/game/styles/lair/craft";
import { secondsLeft } from "~/app/services/game/styles/slimes/craft";
import { isHead } from "~/app/services/game/tiamat/kinds";
import { isSoaked } from "~/app/services/game/weapons/effects";
import { isHidden as isCovered } from "~/app/services/game/world/conditions";
import { HEADS } from "~/resources/art/creatures/heads";
import { coatOf } from "~/resources/art/foe";
import { BLOW_RADIUS } from "~/resources/art/spells/blows/blow-radius";
import { place, snap } from "~/resources/art/sprite";

import type { Area } from "../hud-layout";

import { BUBBLE, placeBubbles } from "../bubbles";
import { grownBy } from "../foe-size";

import type { Brush, Scene, Standing } from "./scene";
import type { Tone } from "./studio";
import type { Naming } from "./titles";

import { aftermathOf } from "./aftermath";
import { drawStars, isStunned } from "./blows";
import { castShadow, drawBody, drawLight, hold, stride } from "./brush";
import { drawChills } from "./chill";
import { drawBody as drawFallen, drawCreature, scaleOf } from "./creatures";
import { drawFinder, drawHordeSigns, haloOf, holesOf, solidityOf } from "./hordes";
import { BURN } from "./light";
import { drawRim, drawWarnings, FLOOR, patchesOf } from "./marks";
import { belongingsOf, drawPastimeSign, practiceOf } from "./pastimes";
import { drawWantedName, wantedArea } from "./requests";
import { drawHoldings, drawName, nameArea } from "./rivals";
import { risingOf } from "./sanctuaries";
import { drawEffectAt, isCreature, prepareCast, toned } from "./studio";
import { detailsOf, drawDetailSigns, drawFoeTells, drawOverFoe } from "./styles/draw";
import { drawThrowSigns, throwsOf } from "./throws";
import { queenOf } from "./tiamat";
import { drawTraitNames, drawTraits, traitNamesHeight } from "./traits";
import { warningPaint } from "./warning-paint";
import { workingsOf } from "./workings";

/** The row where the head of a skeleton ends. */
const NECK = 13;

/** How much a bat, which is little more than its head, grows with giant heads. */
const ALL_HEAD = 1.25;

/** How much higher the signs go over a giant head, in units of the game. */
const OVER_GIANT = 7;

/** How high over a head of Tiamat its signs go, clear of the crown, in units. */
const OVER_HEAD = 58;

/** The angle a skeleton lets its blade hang at, by where it faces. */
const REST: Readonly<Record<Foe["facing"], number>> = {
	down: 0.9,
	right: 0.7,
	up: -0.9,
	left: Math.PI - 0.7,
};

/** Where a guard's shield is, from its feet: its middle, its lower edge, and how far it leans. */
interface ShieldPose {
	/** Toward the side of the screen of the arm that holds it. */
	across: number;
	lift: number;
	lean: number;
}

/** A guard's shield, always raised before it. Seen from behind, the body hides most of it. */
const SHIELD_UP: Readonly<Record<Foe["facing"], ShieldPose>> = {
	down: { across: 3, lift: 2, lean: 0 },
	right: { across: 7, lift: 1, lean: 0 },
	up: { across: 3, lift: 5, lean: 0 },
	left: { across: 7, lift: 1, lean: 0 },
};

/** A guard's shield thrown outwards in its hand while it is off balance. */
const SHIELD_OUT: ShieldPose = { across: 8, lift: 8, lean: 0.9 };

/** How worn a guard's shield looks for its condition, so the player sees how close it is to breaking. */
function wearOf(condition: number): "" | "_CRACKED" | "_SPLIT" {
	if (condition > 0.85) return "";
	return condition > 0.45 ? "_CRACKED" : "_SPLIT";
}

/** The side of the screen a guard's shield arm is on, the same one in everything it does. */
const SHIELD_ARM: Readonly<Record<Foe["facing"], "left" | "right">> = {
	down: "right",
	right: "right",
	up: "left",
	left: "left",
};

/** The angle a guard keeps its blade at in its other hand: raised, and clear of the shield. */
const GUARD_BLADE: Readonly<Record<Foe["facing"], number>> = {
	...REST,
	right: -Math.PI / 2 - 0.35,
	left: -Math.PI / 2 + 0.35,
};

/** How high over its feet the signs of one of the first foes go, in units; the others have their heads. */
const SIGNS = { bat: 30, others: 32, over: 7 } as const;

/** How wide a boss is against the marks of one: they are drawn for forty units. */
const BOSS_WIDE = 1.2;

/** How far from the feet of the character its marks are sorted, so nothing gets between them and its body. */
const NEAR = 0.01;

/** How high the bubble of a foe jumps as it comes up, in units, and for how many seconds. */
const POP = { height: 5, time: 0.18 } as const;

/** The foes in sight: one that waits in the undergrowth shows only once it wakes. */
export function foesInSight({ room }: Pick<Scene["game"], "room">): Foe[] {
	return room.foes.filter(
		(foe) => foe.isDummy !== true && (foe.action.kind !== "idle" || !isCovered(room, foe)),
	);
}

/** Draws a foe with the marks of what it suffers, and the flames that wrap it, which shrink as they go out. */
function drawSuffering(brush: Brush, scene: Scene, foe: Foe): void {
	let { artwork, time } = scene;
	let isHidden = foe.mind?.hidden === true;
	let heat = isHidden ? 0 : Math.min(1, foe.burning / BURN.fades);
	let isLarge = isBoss(foe.species);
	let wrap = (moments: Picture[]) => {
		if (heat <= 0 || isLarge) return;
		let isBat = foe.species === "bat";
		let size = grownBy(foe) * (isBat ? 0.7 : 1) * (0.4 + 0.6 * heat);
		let picture = moments[Math.floor(time * 9 + foe.id) % moments.length]!;
		drawBody(brush, picture, snap(foe.x), snap(foe.y) + (isBat ? -4 : 2), size);
	};
	wrap(artwork.flames.behind);
	if (isCreature(foe.species)) {
		if (!isBlinking(foe, time)) drawCreature(brush, scene, foe);
	} else drawFoe(brush, scene, foe);
	drawHoldings(brush, scene, foe);
	drawOverFoe(brush, scene, foe);
	wrap(artwork.flames.before);
	if (isHidden) return;
	let mark = (state: string, opacity: number) => {
		let size = isLarge ? BOSS_WIDE : scaleOf(foe);
		let play = { time: time + foe.id * 0.3, size, opacity };
		drawEffectAt(brush, `${isLarge ? "boss-state" : "state"}/${state}`, foe, play);
	};
	if (isLarge && heat > 0) mark("burning", heat);
	if (foe.slowed > 0) mark("slowed", Math.min(1, foe.slowed / 0.4));
	if (isSoaked(foe)) mark("soaked", Math.min(1, foe.soaked / 0.4));
	if (foe.poisoned > 0) mark("poisoned", Math.min(1, foe.poisoned / 0.4));
	if (isRoused(foe)) drawRoused(brush, foe, time);
}

/** The last seconds of a foe that is about to be gone, in which it blinks, and how many times in each. */
const LEAVING = { lasts: 5, blinks: 6 } as const;

/** Whether a foe that is about to sink into the floor is in the dark half of a blink. */
function isBlinking(foe: Foe, time: number): boolean {
	let left = secondsLeft(foe);
	return left !== null && left < LEAVING.lasts && (time * LEAVING.blinks) % 1 < 0.4;
}

/** Draws a foe, whom the character is seen through when it is one of a horde that stands before them. */
function drawAmong(brush: Brush, scene: Scene, foe: Foe): void {
	let solid = solidityOf(scene.game, foe);
	let sways = (foe.mind?.dancing ?? 0) > 0 && !scene.effects.calm;
	if (solid === 1 && !sways) return drawSuffering(brush, scene, foe);
	brush.context.save();
	if (sways) {
		let hop = Math.abs(Math.sin(scene.time * 9)) * 2.5;
		brush.context.translate(snap(Math.sin(scene.time * 9) * 3), -snap(hop));
	}
	brush.context.globalAlpha = solid;
	drawSuffering(brush, scene, foe);
	brush.context.restore();
}

/** Whether something makes a foe faster now: the song of another one, or its own fury. */
function isRoused(foe: Foe): boolean {
	if ((foe.mind?.roused ?? 0) > 0) return true;
	return foe.species === "berserker" && furyOf(foe) > 0;
}

/** Draws what a song leaves on a foe: a ring at its feet, and sparks that climb around it. */
function drawRoused({ context }: Brush, foe: Foe, time: number): void {
	context.fillStyle = "#ffe070";
	for (let spark = 0; spark < 4; spark++) {
		let up = (time * 1.3 + spark * 0.25 + foe.id * 0.1) % 1;
		let angle = spark * 1.7 + time * 2;
		context.globalAlpha = 1 - up;
		context.fillRect(snap(foe.x + Math.cos(angle) * 10), snap(foe.y - up * 26), 1, 2);
	}
	context.globalAlpha = 0.5;
	drawRim(context, foe, 10, time * 3);
	context.globalAlpha = 1;
}

/** The color a foe of the first floors takes from what slows, poisons or soaks it, or from being stone. */
function tintOf(foe: Foe): "frozen" | "gilded" | "slowed" | "poisoned" | "soaked" | "stone" | null {
	if ((foe.mind?.gilded ?? 0) > 0) return "gilded";
	if ((foe.mind?.frozen ?? 0) > 0) return "frozen";
	if (isStone(foe)) return "stone";
	if (foe.slowed > 0) return "slowed";
	if (foe.poisoned > 0) return "poisoned";
	return isSoaked(foe) ? "soaked" : null;
}

/**
 * Draws one of the first foes with what it carries, trembling while it prepares an attack, in the color of
 * what it suffers unless another one is asked for.
 */
export function drawFoe(
	brush: Brush,
	{ artwork, time }: Pick<Scene, "artwork" | "time">,
	foe: Foe,
	tone: Tone | null = tintOf(foe),
): void {
	let { action } = foe;
	let struck = action.kind === "stagger" && action.time < 0.09;
	let coat: keyof FoePictures = struck ? "flash" : coatOf(foe);
	let tint = struck ? null : tone;
	let tremble = action.kind === "windup" ? snap(Math.sin(time * 70)) : 0;
	let x = snap(foe.x) + tremble;
	let y = snap(foe.y);
	let size = grownBy(foe);
	if (foe.species === "bat") {
		let beat = Math.floor(time * 10 + foe.id) % 4;
		castShadow(brush, foe.x, foe.y, size * 0.6);
		drawBody(
			brush,
			toned(artwork.bats[coat][beat]!, tint),
			x,
			y - 7,
			size * (brush.isGiant ? ALL_HEAD : 1),
		);
		return;
	}
	let blow = practiceOf(foe);
	let aim = iife(() => {
		if (action.kind === "windup" || action.kind === "charge") return action.aim;
		if (blow === "gathers") return { x: FACINGS[foe.facing].x * 0.8, y: -0.6 };
		return FACINGS[foe.facing];
	});
	let attacks = action.kind === "windup" || action.kind === "charge" || blow !== null;
	let mirror = foe.facing === "left" ? -1 : 1;
	let shielded = foe.shield !== null && foe.shield > 0;
	let hand = iife(() => {
		if (!shielded) return mirror;
		return SHIELD_ARM[foe.facing] === "right" ? -1 : 1;
	});
	let back = iife(() => {
		if (foe.species === "archer") return 6;
		if (action.kind === "windup") return -4;
		if (blow === "strikes") return 10;
		return shielded && aim.y ** 2 < aim.x ** 2 ? 10 : 6;
	});
	let grip = attacks
		? { x: x + aim.x * back, y: y - 7 + aim.y * back, turn: Math.atan2(aim.y, aim.x) }
		: {
				x: x + 6 * hand,
				y: y - 7,
				turn: foe.species === "archer" ? 0 : (shielded ? GUARD_BLADE : REST)[foe.facing],
			};
	let arm = () => {
		if (foe.species === "archer") hold(brush, artwork.items.BOW, { ...grip, from: [0, 5] });
		else hold(brush, artwork.items.RUSTY_BLADE, { ...grip, from: [2, 2] });
	};

	castShadow(brush, foe.x, foe.y, size);
	let isOut = shielded && !isGuarding(foe);
	let isBehind = isOut || foe.facing === "up";
	if (aim.y < 0) arm();
	if (shielded && isBehind) drawBoneShield(brush, artwork, foe, { x, y }, size);
	let frame = action.kind === "idle" && huntOf(foe) === null ? 0 : stride(foe.walked);
	let bodies = isOut ? artwork.guards[SHIELD_ARM[foe.facing]] : artwork.skeletons;
	drawBody(brush, toned(bodies[coat][frame]!, tint), x, y, size, NECK);
	if (aim.y >= 0) arm();
	if (shielded && !isBehind) drawBoneShield(brush, artwork, foe, { x, y }, size);
}

/**
 * Draws a guard's shield, the sign of which way it faces: raised before the side it covers, or
 * thrown outwards in its hand while it is off balance.
 */
function drawBoneShield(
	brush: Brush,
	{ items }: Artwork,
	foe: Foe,
	{ x, y }: Vector,
	size: number,
): void {
	let { facing } = foe;
	let isOut = !isGuarding(foe);
	let { across, lean, lift } = isOut ? SHIELD_OUT : SHIELD_UP[facing];
	let side = SHIELD_ARM[facing] === "right" ? 1 : -1;
	let isTurned = isOut || facing === "left" || facing === "right";
	let { context } = brush;
	context.save();
	context.translate(x + snap(across * size) * side, y - snap(lift * size));
	context.scale(side, 1);
	context.rotate(lean);
	let wear = wearOf(foe.shield ?? 1);
	let picture = isTurned ? items[`BONE_SHIELD_SIDE${wear}`] : items[`BONE_SHIELD${wear}`];
	drawBody(brush, picture, 0, 0, size);
	context.restore();
}

/**
 * Draws the bubble of each foe that has just noticed the character, over the dark and with a light of
 * its own, so it tells of a foe nobody sees yet. It jumps as it comes up.
 */
export function drawNotices(
	brush: Brush,
	scene: Scene,
	origin: Vector,
	panels: ReadonlyArray<Area>,
): void {
	let { artwork, game } = scene;
	let { context } = brush;
	let { height, visible } = brush.size;
	let screen = { left: 0, top: 0, right: visible, bottom: height };
	let { NOTICE: body, NOTICE_TAIL: tail } = artwork.items;
	for (let bubble of placeBubbles(game.room.foes, origin, screen, panels)) {
		let { foe, tail: middle, x, y } = bubble;
		let shown = foe.traits === undefined ? NOTICE_TIME : TRAITS.named;
		let share = Math.min(1, (shown - foe.noticed) / POP.time);
		let top = snap(y - Math.sin(share * Math.PI) * POP.height);
		context.globalCompositeOperation = "lighter";
		context.globalAlpha = 0.7;
		drawLight(context, artwork.lights.fireGlow, { x: x + 5.5, y: top + 5.5 }, 0.2);
		context.globalCompositeOperation = "source-over";
		context.globalAlpha = 1;
		place(context, body, x, top);
		place(context, tail, middle - 2, top + BUBBLE.height - 1);
		drawTraitNames(brush, scene, bubble);
	}
}

/** The line a shot is about to follow. */
function drawAim(brush: Brush, foe: Foe, aim: Vector, late: boolean): void {
	brush.context.fillStyle = `${warningPaint(brush.warnings, late ? "#ff5040" : "#ffd35a", late)}${late ? "c0" : "70"}`;
	for (let distance = 16; distance < 130; distance += 6) {
		let x = snap(foe.x + aim.x * distance);
		brush.context.fillRect(x, snap(foe.y - 8 + aim.y * distance), 2, 1);
	}
}

/**
 * What the character suffers, around its body: flames behind and before it, ice at its feet and bubbles of
 * poison. The marks are those of the foes, so each one is learned once.
 */
export function ailmentsOf(brush: Brush, { artwork, game, time }: Scene): Standing[] {
	let { hero } = game;
	let heat = Math.min(1, hero.burning / BURN.fades);
	let flames = (moments: Picture[]) => {
		if (heat <= 0) return;
		let picture = moments[Math.floor(time * 9) % moments.length]!;
		drawBody(brush, picture, snap(hero.x), snap(hero.y) + 2, 0.4 + 0.6 * heat);
	};
	let mark = (state: string, left: number) => {
		if (left <= 0) return;
		drawEffectAt(brush, `state/${state}`, hero, { time, opacity: Math.min(1, left / 0.4) });
	};
	return [
		{ y: hero.y - NEAR, draw: () => flames(artwork.flames.behind) },
		{
			y: hero.y + NEAR,
			draw: () => {
				flames(artwork.flames.before);
				mark("slowed", hero.slowed);
				mark("poisoned", hero.poisoned);
			},
		},
	];
}

/**
 * The foes of the room, each drawn at its turn, with those who have just fallen, the blows that have just
 * landed, what they left on the floor and what the character suffers from them.
 */
export function foesOf(brush: Brush, scene: Scene): Standing[] {
	let { game, time } = scene;
	prepareCast(game, brush.isGiant);
	let { bodies, bursts } = aftermathOf(scene);
	return [
		...foesInSight(game)
			.filter(({ species }) => !isHead(species))
			.map((foe) => ({ y: foe.y, draw: () => drawAmong(brush, scene, foe) })),
		...queenOf(brush, scene),
		...risingOf(brush, scene),
		...holesOf(brush, scene),
		...haloOf(brush, scene),
		...ailmentsOf(brush, scene),
		...patchesOf(brush, scene),
		...workingsOf(brush, scene),
		...detailsOf(brush, scene),
		...belongingsOf(brush, scene),
		...throwsOf(brush, scene),
		...bodies
			.filter(({ foe }) => !isHead(foe.species))
			.map(({ foe, since }) => ({
				y: FLOOR + 1,
				draw: () => drawFallen(brush, scene, foe, time - since),
			})),
		...bursts
			.filter(({ name }) => name.startsWith("blow/"))
			.map(({ name, since, size, x, y }) => ({
				y: y + size * BLOW_RADIUS * 0.5,
				draw: () => void drawEffectAt(brush, name, { x, y }, { time: time - since, size }),
			})),
	];
}

/** How high over the feet of a foe its signs go. */
function signHeight(foe: Foe, isGiant: boolean): number {
	let { species } = foe;
	if (isHead(species)) return OVER_HEAD;
	let over = isGiant ? OVER_GIANT : 0;
	if (isCreature(species)) return HEADS[species] * scaleOf(foe) + SIGNS.over + over;
	return (species === "bat" ? SIGNS.bat : SIGNS.others) + (grownBy(foe) - 1) * 24 + over;
}

/** Where the name of a foe goes by the height of its signs: over the names of its traits while those show. */
export function nameTop(foe: Foe, top: number): number {
	return top - traitNamesHeight(foe);
}

/** The room the names over the foes of a room take, those of rivals and of whoever somebody asked about. */
export function foeNameAreas(scene: Naming, brush: Pick<Brush, "isGiant" | "size">): Area[] {
	return foesInSight(scene.game)
		.filter(({ mind }) => mind?.hidden !== true)
		.flatMap((foe) => {
			let top = nameTop(foe, snap(foe.y - signHeight(foe, brush.isGiant)));
			return [nameArea(scene, brush, foe, top), wantedArea(scene, brush, foe, top)];
		})
		.filter((area) => area !== null);
}

/** The way each shot a foe prepares will go, spread around its aim; empty for any other attack. */
export function shotsOf(game: Scene["game"], foe: Foe): Vector[] {
	let { action } = foe;
	if (action.kind !== "windup") return [];
	let { aim } = action;
	let move = moveOf(game, foe, action.move);
	if (move.kind !== "shoot") return foe.species === "archer" ? [aim] : [];
	let { count = 1, spread = 0 } = move;
	return Array.from({ length: count }, (_, index) => {
		let turn = (index - (count - 1) / 2) * spread;
		let [cos, sin] = [Math.cos(turn), Math.sin(turn)];
		return { x: aim.x * cos - aim.y * sin, y: aim.x * sin + aim.y * cos };
	});
}

/** Draws over each foe the warning of its attack or the drops of its tiredness, above the dark. */
export function drawFoeSigns(brush: Brush, scene: Scene): void {
	let { game, time } = scene;
	let { context } = brush;
	drawChills(brush, scene);
	drawWarnings(brush, scene);
	drawThrowSigns(brush, scene);
	drawDetailSigns(brush, scene);
	drawHordeSigns(brush, scene);
	drawFinder(brush, scene);
	for (let foe of foesInSight(game)) {
		if (foe.mind?.hidden === true) continue;
		drawFoeTells(brush, scene, foe);
		let tall = signHeight(foe, brush.isGiant);
		let top = snap(foe.y - tall);
		drawTraits(brush, scene, foe, tall - SIGNS.over);
		drawPastimeSign(brush, scene, foe, top);
		let x = snap(foe.x);
		drawName(brush, scene, foe, nameTop(foe, top));
		drawWantedName(brush, scene, foe, nameTop(foe, top));
		if (foe.action.kind === "windup") {
			let late = (signalOf(foe) ?? 0) > 0.6;
			context.fillStyle = "#1a1624";
			context.fillRect(x - 2, top - 1, 4, 9);
			context.fillStyle = warningPaint(brush.warnings, late ? "#ff5040" : "#ffd35a", late);
			context.fillRect(x - 1, top, 2, 4);
			context.fillRect(x - 1, top + 5, 2, 2);
			for (let way of shotsOf(game, foe)) drawAim(brush, foe, way, late);
		} else if (isStunned(foe)) {
			let head = { x: foe.x, y: foe.y - tall + SIGNS.over };
			if (isBoss(foe.species)) drawEffectAt(brush, "boss-state/stunned", head, { time });
			else drawStars(brush, scene, foe, tall - 6);
		} else if (isTired(foe)) {
			let drop = Math.floor(time * 6) % 4;
			context.fillStyle = "#9fd8ff";
			context.fillRect(x + 7, top + 6 + drop, 1, 2);
			context.fillRect(x - 8, top + 8 + ((drop + 2) % 4), 1, 2);
		}
	}
}
