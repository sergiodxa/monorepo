/**
 * What flies and bursts over a room: the arrows and what foes shoot, the bits that jump off a hit, and
 * everything the character's spells leave in the air and on the floor, with the light it gives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellFall, SpellZone } from "~/app/services/game/magic/field";
import type { SpellElement } from "~/app/services/game/magic/spells";
import type { Arrow, ArrowLook, Vector } from "~/app/services/game/types";

import { SCREEN, sizeOf, TILE } from "~/app/services/game/floor";
import { twoHanderOf } from "~/app/services/game/gear";
import { MIST } from "~/app/services/game/magic/branches/darkness/balance";
import { BLIZZARD, PRISON } from "~/app/services/game/magic/branches/ice/balance";
import { SANCTUARY } from "~/app/services/game/magic/branches/light/balance";
import { GALE, HURRICANE, WHIRLWIND } from "~/app/services/game/magic/branches/wind/balance";
import { SPELLBOOK } from "~/app/services/game/magic/spells";
import { lightningBetween } from "~/resources/art/spells/lightning";
import { snap } from "~/resources/art/sprite";

import { RING_TIME } from "../effects";
import { metalOf } from "../outfit";

import type { Brush, Scene, Standing } from "./scene";
import type { EffectPlay } from "./studio";

import { aftermathOf, LINE_TIME } from "./aftermath";
import { alliesLights } from "./allies";
import { castShadow, hold } from "./brush";
import { BURN } from "./light";
import { FLOOR, shiningMarks } from "./marks";
import { drawEffectAt } from "./studio";

/** The seconds a zone takes to fade at its end. */
const FADES = 0.4;

/** The distance between two flames of a wall, in units. */
const FLAMES_APART = 10;

/** How high a meteor starts, and how far to a side for each unit it falls. */
const SKY = { height: 150, lean: 0.35 } as const;

/** The effect of each thing a foe shoots, and its size; an arrow has its own picture. */
const SHOT_LOOKS: Readonly<Record<Exclude<ArrowLook, "arrow">, { name: string; size: number }>> = {
	web: { name: "shot/web", size: 1 },
	venom: { name: "shot/venom", size: 1 },
	stone: { name: "shot/stone", size: 1 },
	fire: { name: "fireball/flight", size: 0.8 },
	ice: { name: "shard/flight", size: 0.9 },
	bolt: { name: "spark/flight", size: 0.9 },
	wind: { name: "gust/flight", size: 0.9 },
	ray: { name: "ray-of-light/flight", size: 0.9 },
	dart: { name: "venom-dart/flight", size: 1 },
};

/** The radius the floor a spell leaves is drawn for, by its kind. */
const GROUNDS = {
	fire: { name: "meteor/area", radius: 30 },
	ice: { name: "ice-prison/area", radius: 30 },
	charge: { name: "storm/area", radius: 14 },
} as const;

/** How a round place is drawn: at each size it can have, and whether it lies on the floor or stands on it. */
interface Area {
	name: string;
	radius: number;
	/** Its drawing once it reaches further, for the ones that grow. */
	wide?: { name: string; radius: number };
	isFlat?: boolean;
}

/** The places a spell keeps around, by their kind. */
const AREAS: Readonly<
	Record<Exclude<SpellZone["kind"], keyof typeof GROUNDS | "wall" | "eclipse">, Area>
> = {
	blizzard: {
		name: "blizzard/area",
		radius: BLIZZARD.radius,
		wide: { name: "blizzard/wide", radius: BLIZZARD.wider },
	},
	whirlwind: {
		name: "whirlwind/area",
		radius: WHIRLWIND.radius,
		wide: { name: "whirlwind/wide", radius: WHIRLWIND.wider },
	},
	hurricane: { name: "hurricane/area", radius: HURRICANE.radius },
	gale: { name: "hurricane/gale", radius: GALE.radius },
	sanctuary: {
		name: "sanctuary/area",
		radius: SANCTUARY.radius,
		wide: { name: "sanctuary/wide", radius: SANCTUARY.wider },
		isFlat: true,
	},
	mist: {
		name: "mist/area",
		radius: MIST.radius,
		wide: { name: "mist/wide", radius: MIST.wider },
	},
};

/** The bursts that take their turn among what stands, by whether they lie on the floor, so nobody is lost behind them. */
const RISING: Readonly<Record<string, "floor" | "standing">> = {
	"spikes/impact": "standing",
	"healing/impact": "floor",
	"healing/explosion": "floor",
};

/** The dark an eclipse leaves over a room, how far its sun is up the room from where it was cast, and its light. */
const GLOOM = { color: "#1a0833", strength: 0.4, high: 104, light: 1.3 } as const;

/** How much further the light of a branch reaches than the others'. */
const REACHES: Readonly<Partial<Record<SpellElement, number>>> = { light: 1.6 };

/** What gives light, which the dark opens for. */
export interface SpellLight extends Vector {
	glow: SpellElement;
	/** A share of the size of the light of a fire. */
	size: number;
}

/** Draws what a foe shot, or answers false for a plain arrow and for one still being painted. */
function drawShot(brush: Brush, { look, x, y }: Arrow, turn: number, time: number): boolean {
	if (look === undefined || look === "arrow") return false;
	let { name, size } = SHOT_LOOKS[look];
	return drawEffectAt(brush, name, { x, y: y - 4 }, { time, turn, size });
}

/** Draws what is in the air, turned to where it goes: arrows and shots with their shadow, and spells. */
export function drawArrows(brush: Brush, { artwork, game, time }: Scene): void {
	let bow = twoHanderOf(game.progress.gear);
	for (let arrow of game.arrows) {
		let turn = Math.atan2(arrow.velocity.y, arrow.velocity.x);
		castShadow(brush, arrow.x, arrow.y + 6, 0.5);
		if (arrow.shot !== undefined && bow !== null) {
			let grip = { x: arrow.x, y: arrow.y - 4, turn };
			let { trail } = artwork.strikes;
			let isPiercing = arrow.shot.through > 0;
			if (isPiercing) hold(brush, trail[Math.floor(time * 14) % 2]!, { ...grip, from: [15, 1.25] });
			hold(brush, artwork.arms.arrows[metalOf(bow)], { ...grip, from: [9, 2.5] });
			continue;
		}
		if (drawShot(brush, arrow, turn, time)) continue;
		hold(brush, artwork.items.ARROW, { x: arrow.x, y: arrow.y - 4, turn, from: [9, 1] });
	}
	for (let { cast, velocity, x, y } of game.magic.field.bolts) {
		castShadow(brush, x, y + 6, 0.5);
		let turn = Math.atan2(velocity.y, velocity.x);
		drawEffectAt(brush, `${cast.spell}/flight`, { x, y }, { time, turn });
	}
}

/** Draws the effects, over everything that stands and under the dark. */
export function drawEffects(brush: Brush, scene: Scene): void {
	let { context } = brush;
	let { effects } = scene;
	drawMagic(brush, scene);
	for (let bit of effects.bits) {
		context.fillStyle = bit.paint;
		context.fillRect(snap(bit.x), snap(bit.y), 2, 2);
	}
	for (let ring of effects.rings) {
		let share = ring.time / RING_TIME;
		context.globalAlpha = 1 - share;
		context.fillStyle = ring.paint;
		for (let dot = 0; dot < 24; dot++) {
			let angle = (dot / 24) * Math.PI * 2;
			let radius = 6 + share * 18;
			let x = ring.x + Math.cos(angle) * radius;
			context.fillRect(snap(x), snap(ring.y + Math.sin(angle) * radius), 2, 2);
		}
		context.globalAlpha = 1;
	}
}

/** Draws what magic leaves over everything: its bursts, its lines of lightning and the clouds of a storm. */
function drawMagic(brush: Brush, scene: Scene): void {
	let { game, time } = scene;
	let { context } = brush;
	let { bursts, lines } = aftermathOf(scene);
	for (let { name, since, size, x, y } of bursts) {
		if (!name.startsWith("blow/") && RISING[name] === undefined)
			drawEffectAt(brush, name, { x, y }, { time: time - since, size });
	}
	for (let { from, since, to } of lines) {
		let step = Math.floor(time * 20);
		context.globalAlpha = 1 - ((time - since) / LINE_TIME) * 0.5;
		for (let stroke of lightningBetween([from.x, from.y - 10], [to.x, to.y - 10], step)) {
			context.fillStyle = stroke.color;
			context.fillRect(stroke.x, stroke.y, stroke.width, stroke.height);
		}
		context.globalAlpha = 1;
	}
	drawEclipse(brush, scene);
	if (game.magic.field.storms.length === 0) return;
	for (let cloud = 0; cloud < 3; cloud++) {
		let drift = Math.sin(time * 0.6 + cloud * 2) * 8;
		let at = { x: (SCREEN.width * (cloud + 0.5)) / 3 + drift, y: 26 + (cloud % 2) * 6 };
		drawEffectAt(brush, "storm/clouds", at, { time: time + cloud * 0.4 });
	}
}

/** Where the sun of an eclipse is: up the room from the place it was cast at, on its wall at most. */
function sunOf({ x, y }: SpellZone): Vector {
	return { x, y: Math.max(TILE * 1.5, y - GLOOM.high) };
}

/** How dark an eclipse is now, from 0 to 1: it falls at its beginning and lifts at its end. */
function shadeOf(zone: SpellZone): number {
	return (playOf(zone).opacity ?? 1) * Math.min(1, zone.time / FADES);
}

/** Draws the gloom of an eclipse over the room. */
function drawEclipse(brush: Brush, { game }: Scene): void {
	let zone = game.magic.field.zones.find(({ kind }) => kind === "eclipse");
	if (zone === undefined) return;
	let { context } = brush;
	let { columns, rows } = sizeOf(game.room);
	context.globalAlpha = shadeOf(zone) * GLOOM.strength;
	context.fillStyle = GLOOM.color;
	context.fillRect(0, 0, columns * TILE, rows * TILE);
	context.globalAlpha = 1;
}

/** How a zone looks now: it grows at its beginning and fades at its end. */
function playOf({ length, time }: SpellZone): EffectPlay {
	return { time, opacity: Math.max(0, Math.min(1, (length - time) / FADES)) };
}

/** The flames of a wall, each at its turn, from one of its ends to the other. */
function flamesOf(brush: Brush, zone: SpellZone): Standing[] {
	let { half, length, time, x, y } = zone;
	let long = Math.hypot(half.x, half.y) * 2;
	let count = Math.max(2, Math.round(long / FLAMES_APART) + 1);
	return Array.from({ length: count }, (_, index) => {
		let share = (index / (count - 1)) * 2 - 1;
		let at = { x: x + half.x * share, y: y + half.y * share };
		let { opacity = 1 } = playOf(zone);
		let draw = () => {
			if (time < 1 / 3) drawEffectAt(brush, "wall-of-flames/rise", at, { time });
			else if (length - time < 1 / 3) {
				drawEffectAt(brush, "wall-of-flames/ends", at, { time: 1 / 3 - (length - time), opacity });
			} else drawEffectAt(brush, "wall-of-flames/area", at, { time: time + index / 9 });
		};
		return { y: at.y, draw };
	});
}

/** What a zone puts in the room. */
function zoneOf(brush: Brush, zone: SpellZone): Standing[] {
	let { kind, radius, x, y } = zone;
	if (kind === "wall") return flamesOf(brush, zone);
	if (kind === "eclipse") {
		let sun = { time: zone.time, opacity: shadeOf(zone) };
		return [{ y: FLOOR, draw: () => void drawEffectAt(brush, "eclipse/sun", sunOf(zone), sun) }];
	}
	let play = playOf(zone);
	if (kind !== "fire" && kind !== "ice" && kind !== "charge") {
		let { isFlat = false, wide, ...area } = AREAS[kind];
		let grown = wide ?? area;
		let look = radius > (area.radius + grown.radius) / 2 ? grown : area;
		let size = radius / look.radius;
		let draw = () => void drawEffectAt(brush, look.name, { x, y }, { ...play, size });
		return [{ y: isFlat ? FLOOR : y + radius, draw }];
	}
	let ground = GROUNDS[kind];
	let size = radius / ground.radius;
	return [
		{ y: FLOOR, draw: () => void drawEffectAt(brush, ground.name, { x, y }, { ...play, size }) },
	];
}

/** The part of a prison that shows at a moment, and the moment it began at. */
function prisonAt(time: number, length: number): { name: string; time: number } {
	if (time < 3 / 16) return { name: "ice-prison/rise", time };
	if (length - time < 0.5) return { name: "ice-prison/cracks", time: 0.5 - (length - time) };
	return { name: "ice-prison/hold", time };
}

/** What is about to land: the sign on the floor, and what comes down on it. */
function fallOf(brush: Brush, { kind, length, radius, time, x, y }: SpellFall): Standing[] {
	let at = { x, y };
	if (kind === "bolt") {
		return [{ y: FLOOR, draw: () => void drawEffectAt(brush, "storm/sign", at, { time }) }];
	}
	if (kind === "prison") {
		let { name, ...play } = prisonAt(time, length);
		let size = Math.max(1, radius / PRISON.radius);
		return [{ y: y + 2, draw: () => void drawEffectAt(brush, name, at, { ...play, size }) }];
	}
	if (kind === "spike") {
		return [{ y: FLOOR, draw: () => void drawEffectAt(brush, "spikes/sign", at, { time }) }];
	}
	let left = SKY.height * (1 - Math.min(1, time / length));
	let rock = { x: x + left * SKY.lean, y: y - left };
	return [
		{ y: FLOOR, draw: () => void drawEffectAt(brush, "meteor/shadow", at, { time }) },
		{ y: y + radius, draw: () => void drawEffectAt(brush, "meteor/flight", rock, { time }) },
	];
}

/** What the character's magic puts in the room, each part at its turn, with the circle of a chant. */
export function spellsOf(brush: Brush, scene: Scene): Standing[] {
	let { game, time } = scene;
	let { chant, field } = game.magic;
	let standing = [
		...field.zones.flatMap((zone) => zoneOf(brush, zone)),
		...field.falls.flatMap((fall) => fallOf(brush, fall)),
		...aftermathOf(scene).bursts.flatMap(({ name, since, size, x, y }): Standing[] => {
			let place = RISING[name];
			if (place === undefined) return [];
			let draw = () => void drawEffectAt(brush, name, { x, y }, { time: time - since, size });
			return [{ y: place === "floor" ? FLOOR : y, draw }];
		}),
	];
	if (chant === null) return standing;
	let circle = `chant/${SPELLBOOK[chant.spell].element}`;
	let isOpening = chant.time < 0.25;
	let play = { time: isOpening ? chant.time : time };
	let name = `${circle}/${isOpening ? "opens" : "turns"}`;
	return [...standing, { y: FLOOR, draw: () => void drawEffectAt(brush, name, game.hero, play) }];
}

/** Everything that gives light: spells, the shots of foes, what still burns, and the character on fire. */
export function lightsOf(scene: Scene): SpellLight[] {
	let { game } = scene;
	let lights: SpellLight[] = [];
	let { burning, x: across, y: down } = game.hero;
	if (burning > 0) {
		let size = BURN.light * Math.min(1, burning / BURN.fades);
		lights.push({ glow: "fire", x: across, y: down - 10, size });
	}
	for (let { look, x, y } of game.arrows) {
		if (look === "fire" || look === "ice") lights.push({ glow: look, x, y: y - 4, size: 0.45 });
		else if (look === "bolt") lights.push({ glow: "lightning", x, y: y - 4, size: 0.45 });
	}
	for (let { kind, radius, x, y } of shiningMarks(scene)) {
		let glow = kind === "shock" ? "lightning" : kind;
		if (glow === "fire" || glow === "ice" || glow === "lightning") {
			lights.push({ glow, x, y, size: 0.3 + radius / 60 });
		}
	}
	let { bursts, lines } = aftermathOf(scene);
	for (let { name, x, y } of bursts) {
		let [spell = ""] = name.split("/");
		let known = Object.entries(SPELLBOOK).find(([id]) => id === spell);
		if (known === undefined || name === "healing/mended") continue;
		let { element, rank } = known[1];
		let isDark = known[0] === "skeleton-mage" && !/rise|falls/.test(name);
		let size = rank === "superior" ? 1 : 0.8;
		lights.push({ glow: isDark ? "darkness" : element, x, y, size });
	}
	for (let { to } of lines) lights.push({ glow: "lightning", x: to.x, y: to.y - 10, size: 0.8 });
	let { chant, field } = game.magic;
	if (chant !== null) {
		let glow = SPELLBOOK[chant.spell].element;
		lights.push({
			glow,
			x: game.hero.x,
			y: game.hero.y,
			size: 0.4 + (chant.time / chant.length) * 0.3,
		});
	}
	lights.push(...alliesLights(game));
	for (let { cast, x, y } of field.bolts) {
		lights.push({ glow: SPELLBOOK[cast.spell].element, x, y, size: 0.6 });
	}
	for (let zone of field.zones) {
		let { cast, half, length, radius, time, x, y } = zone;
		if (zone.kind === "eclipse") {
			lights.push({
				glow: "darkness",
				...sunOf(zone),
				size: GLOOM.light * shadeOf(zone),
			});
			continue;
		}
		let left = Math.min(1, (length - time) / FADES);
		let size = (0.4 + radius / 60) * Math.max(0, left);
		let ends = half.x === 0 && half.y === 0 ? [0] : [-0.8, 0, 0.8];
		let glow = SPELLBOOK[cast.spell].element;
		for (let end of ends) lights.push({ glow, x: x + half.x * end, y: y + half.y * end - 6, size });
	}
	for (let { cast, kind, length, time, x, y } of field.falls) {
		let share = Math.min(1, time / length);
		let glow = SPELLBOOK[cast.spell].element;
		let left = kind === "meteor" ? SKY.height * (1 - share) : 0;
		lights.push({ glow, x: x + left * SKY.lean, y: y - left, size: kind === "bolt" ? 0.3 : 0.7 });
	}
	return lights.map((light) => ({ ...light, size: light.size * (REACHES[light.glow] ?? 1) }));
}
