/**
 * The allies a spell calls: how each stands, walks and strikes, how it comes out of the ground, what it
 * throws, and the bar of its life for a while after a hit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ally } from "~/app/services/game/allies/state";
import type { Vector } from "~/app/services/game/types";
import type { BoneAlly } from "~/resources/art/allies";
import type { Artwork } from "~/resources/art/artwork";
import type { CreaturePose } from "~/resources/art/creatures/creature";

import { ALLIES, ALLY_TIMES } from "~/app/services/game/allies/balance";
import { FACINGS } from "~/app/services/game/combat";
import { POSES } from "~/resources/art/creatures/creature";
import { CREATURES } from "~/resources/art/creatures/index";
import { snap } from "~/resources/art/sprite";
import { PULLS, STRING_AT } from "~/resources/art/weapons";

import type { SpellLight } from "./magic/drawing";
import type { Brush, Scene, Standing } from "./scene";

import { castShadow, drawBody, hold, stride } from "./brush";
import { isMoving } from "./creatures";
import { drawEffectAt, drawLookAt, toned } from "./studio";

/** The pictures of what the skeletons hold. */
type Arms = Artwork["allyArms"];

/** The row where the skull of a skeleton ends. */
const NECK = 13;

/** How high the top of each is over its feet, in units. */
const TALL: Readonly<Record<Ally["kind"], number>> = {
	warrior: 25,
	archer: 25,
	mage: 25,
	golem: 34,
};

/** The seconds a hit leaves an ally in white. */
const FLASH = 0.09;

/** The hop an ally answers an order with: its seconds, and its height in units. */
const HOP = { time: 0.28, high: 5 } as const;

/** The size of the bar of life over an ally, in units, and the colors of its light and its edge. */
const BAR = { width: 14, height: 3, full: "#58e8c0", low: "#f0b050", edge: "#0e2228" } as const;

/** The light its eyes give, as a share of the light of a fire. */
const GLEAM = { skeleton: 0.26, golem: 0.34, dart: 0.5, arrow: 0.3 } as const;

/** Whether an ally is one of the skeletons. */
function isBone(kind: Ally["kind"]): kind is BoneAlly {
	return kind !== "golem";
}

/** The angle an ally holds its blade at, and how far forward: back before a cut, and through it after. */
function bladeOf({ action, facing }: Ally): { turn: number; out: number } {
	let front = FACINGS[facing];
	let rest = facing === "left" ? Math.PI - 0.8 : 0.8;
	if (action.kind !== "windup" && action.kind !== "strike") {
		return { turn: facing === "up" ? -0.8 : rest, out: 6 };
	}
	let aim = Math.atan2(action.aim.y, action.aim.x);
	let side = front.x < 0 ? 1 : -1;
	if (action.kind === "windup") return { turn: aim + side * 1.7, out: 5 };
	let share = Math.min(1, action.time / 0.12);
	return { turn: aim + side * (1.3 - share * 2.5), out: 8 };
}

/** Where the bow points while there is nothing to shoot, by the side the archer looks at. */
const LOWERED: Readonly<Record<Ally["facing"], number>> = {
	right: 0.45,
	left: 2.7,
	down: 0.9,
	up: -0.6,
};

/** Draws the bow of the archer, with an arrow on its string from the start of the signal to the shot. */
function drawBow(brush: Brush, arms: Arms, { action, facing }: Ally, { x, y }: Vector): void {
	let isDrawing = action.kind === "windup";
	let turn = "aim" in action ? Math.atan2(action.aim.y, action.aim.x) : LOWERED[facing];
	let grip = { x: x + Math.cos(turn) * 6, y: y - 6 + Math.sin(turn) * 5, turn };
	let isFull = isDrawing && action.time > ALLIES.archer.windup * 0.45;
	let pull = isFull ? ("full" as const) : ("half" as const);
	let picture = isFull ? arms.bowFull : arms.bowHalf;
	hold(brush, isDrawing ? picture : arms.bow, { ...grip, from: [STRING_AT + 5.5, 8.5] });
	if (isDrawing) hold(brush, arms.arrow, { ...grip, from: [4.5 + PULLS[pull], 2.5] });
}

/** Draws what a skeleton holds in its hand. */
function drawArm(brush: Brush, { artwork, time }: Scene, ally: Ally, { x, y }: Vector): void {
	let { action, facing, kind } = ally;
	let side = facing === "left" ? -1 : 1;
	if (kind === "mage") {
		let raised = action.kind === "windup" ? 4 : 0;
		let at = { x: x + 8 * side, y: y - 1 - raised };
		hold(brush, artwork.allyArms.staff, { ...at, from: [2.5, 16] });
		if (action.kind !== "windup") return;
		let size = 0.3 + 0.7 * (action.time / ALLIES.mage.windup);
		drawEffectAt(brush, "skeleton-mage/flight", { x: at.x, y: at.y - 16 }, { time, size });
		return;
	}
	if (kind === "archer") {
		drawBow(brush, artwork.allyArms, ally, { x, y });
		return;
	}
	let { out, turn } = bladeOf(ally);
	let grip = { x: x + Math.cos(turn) * 2 + 5 * side, y: y - 8 + Math.sin(turn) * (out - 5), turn };
	hold(brush, artwork.allyArms.blade, { ...grip, from: [2, 2.5] });
}

/** Draws the shield of the warrior on the side it looks at. */
function drawShield(brush: Brush, { artwork }: Scene, { facing }: Ally, { x, y }: Vector): void {
	let across = { down: -4, up: 4, left: -7, right: 7 }[facing];
	hold(brush, artwork.allyArms.shield, { x: x + across, y: y - 2, from: [5, 12] });
}

/** Draws a skeleton with what it carries, in white for the instant of a hit. */
function drawSkeleton(brush: Brush, scene: Scene, ally: Ally & { kind: BoneAlly }): void {
	let { facing, kind, sinceHit, walked } = ally;
	let at = placeOf(ally, scene.time);
	let picture = scene.artwork.allies[kind][stride(walked)]!;
	let isBack = facing === "up";
	let carried = () => {
		drawArm(brush, scene, ally, at);
		if (kind === "warrior") drawShield(brush, scene, ally, at);
	};
	if (isBack) carried();
	drawBody(brush, toned(picture, sinceHit < FLASH ? "flash" : null), at.x, at.y, 1, NECK);
	if (!isBack) carried();
}

/** Where an ally is drawn: it trembles while it prepares a strike, and hops as it takes an order. */
function placeOf({ action, sinceSent, x, y }: Ally, time: number): Vector {
	let tremble = action.kind === "windup" ? snap(Math.sin(time * 70) * 0.5) : 0;
	let hop = sinceSent < HOP.time ? Math.sin((sinceSent / HOP.time) * Math.PI) * HOP.high : 0;
	return { x: snap(x) + tremble, y: snap(y - hop) };
}

/** The pose of the golem now, and its frame. */
function postureOf(ally: Ally, time: number): { pose: CreaturePose; frame: number } {
	let { action, walked } = ally;
	if (action.kind === "windup") {
		return { pose: "signal", frame: action.time < ALLIES.golem.windup * 0.3 ? 0 : 1 };
	}
	if (action.kind === "strike") return { pose: "attack", frame: action.time < 0.08 ? 0 : 1 };
	if (action.kind === "stagger") return { pose: "stagger", frame: 0 };
	if (isMoving(ally, time))
		return { pose: "walk", frame: Math.floor(walked / 7) % POSES.walk.frames };
	return { pose: "idle", frame: Math.floor(time * POSES.idle.rate) % POSES.idle.frames };
}

/** Draws the golem. */
function drawGolem(brush: Brush, { time }: Scene, ally: Ally): void {
	let look = { id: "stone-golem", coat: "common", condition: {}, isGiant: brush.isGiant } as const;
	drawLookAt(brush, look, placeOf(ally, time), {
		...postureOf(ally, time),
		facing: ally.facing,
		size: 1,
		tone: ally.sinceHit < FLASH ? "flash" : null,
	});
}

/** Draws an ally, or the part of it that is already out of the ground. */
function drawAlly(brush: Brush, scene: Scene, ally: Ally): void {
	let { context } = brush;
	let { action, kind, x, y } = ally;
	let share = action.kind === "rise" ? Math.min(1, action.time / ALLY_TIMES.rise) : 1;
	castShadow(brush, x, y, (kind === "golem" ? CREATURES["stone-golem"].shadow : 1) * share);
	context.save();
	if (share < 1) {
		context.beginPath();
		context.rect(snap(x) - 40, snap(y) - 60, 80, 61);
		context.clip();
		context.translate(0, snap((1 - share) ** 2 * TALL[kind]));
	}
	if (isBone(kind)) drawSkeleton(brush, scene, { ...ally, kind });
	else drawGolem(brush, scene, ally);
	context.restore();
}

/** The allies of the character, each to draw at its turn. */
export function alliesOf(brush: Brush, scene: Scene): Standing[] {
	return scene.game.allies.map((ally) => ({ y: ally.y, draw: () => drawAlly(brush, scene, ally) }));
}

/** Draws what the allies shot, with its shadow under it. */
export function drawDarts(brush: Brush, { artwork, game, time }: Scene): void {
	for (let { owner, velocity, x, y } of game.darts) {
		castShadow(brush, x, y + 6, 0.5);
		let turn = Math.atan2(velocity.y, velocity.x);
		if (owner.kind === "archer") {
			hold(brush, artwork.allyArms.arrow, { x, y: y - 4, turn, from: [9, 2.5] });
			continue;
		}
		drawEffectAt(brush, "skeleton-mage/flight", { x, y }, { time, turn });
	}
}

/** The light of the eyes of each ally and of each dart, which keeps them in sight in the dark. */
export function alliesLights({ allies, darts }: Scene["game"]): SpellLight[] {
	let eyes = allies.map(({ kind, x, y }) => ({
		glow: "necromancy" as const,
		x,
		y: y - 12,
		size: isBone(kind) ? GLEAM.skeleton : GLEAM.golem,
	}));
	let thrown = darts.map(({ owner, x, y }) =>
		owner.kind === "archer"
			? { glow: "necromancy" as const, x, y, size: GLEAM.arrow }
			: { glow: "darkness" as const, x, y, size: GLEAM.dart },
	);
	return [...eyes, ...thrown];
}

/** Draws over the dark the life of each ally that was hit a moment ago or has little left. */
export function drawAllySigns({ context }: Brush, { game }: Scene): void {
	for (let { kind, life, sinceHit, x, y } of game.allies) {
		let isLow = life < 0.35;
		if (life >= 1 || (sinceHit > ALLY_TIMES.bar && !isLow)) continue;
		let { edge, full, height, low, width } = BAR;
		let [left, top] = [snap(x - width / 2), snap(y - TALL[kind] - 6)];
		let filled = Math.max(0.5, snap((width - 1) * life));
		context.fillStyle = edge;
		context.fillRect(left, top, width, height);
		context.fillStyle = isLow ? low : full;
		context.fillRect(left + 0.5, top + 0.5, filled, height - 1);
	}
}
