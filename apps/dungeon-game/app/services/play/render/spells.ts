/**
 * What flies and bursts over a room: the arrows and what foes shoot, the bits that jump off a hit, and
 * everything the character's spells leave in the air and on the floor, with the light it gives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellId } from "~/app/services/game/magic/spells";
import type { Arrow, ArrowLook, Vector } from "~/app/services/game/types";

import { twoHanderOf, weaponIn } from "~/app/services/game/gear";
import { needsChant, SPELLBOOK } from "~/app/services/game/magic/spells";
import { lightningBetween } from "~/resources/art/spells/lightning";
import { BRANCH_LOOKS } from "~/resources/art/spells/looks/index";
import { snap } from "~/resources/art/sprite";

import { RING_TIME } from "../effects";
import { metalOf } from "../outfit";

import type { SpellLight } from "./magic/drawing";
import type { Brush, Scene, Standing } from "./scene";

import { aftermathOf, LINE_TIME } from "./aftermath";
import { alliesLights } from "./allies/index";
import { ownPicture } from "./arms";
import { castShadow, hold } from "./brush";
import { BURN } from "./light";
import { FADES } from "./magic/drawing";
import { carriedBy, carriedLights, drawOver, FALLS, SHINES, STANDING, ZONES } from "./magic/index";
import { drawThread } from "./magic/threads";
import { FLOOR, shiningMarks } from "./marks";
import { drawMissile } from "./missiles";
import { drawEffectAt } from "./studio";
import { detailLights } from "./styles/draw";
import { throwLights } from "./throws";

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
	bandage: { name: "temple/bandage", size: 1 },
	spine: { name: "reef/spine", size: 1 },
	water: { name: "water-jet/flight", size: 0.9 },
	fist: { name: "far-fist/flight", size: 0.9 },
	wave: { name: "echo-wave/flight", size: 0.9 },
	energy: { name: "energy-spirit/flight", size: 1.1 },
	nail: { name: "nail/flight", size: 1 },
	gloom: { name: "castle/gloom", size: 1 },
	"ghost-flame": { name: "mountain/ghost-flame", size: 1 },
	feather: { name: "aerie/feather", size: 1 },
};

/** Draws what a foe shot, or answers false for a plain arrow and for one still being painted. */
export function drawShot(
	brush: Brush,
	{ look, x, y }: Pick<Arrow, "look" | "x" | "y">,
	turn: number,
	time: number,
): boolean {
	if (look === undefined || look === "arrow") return false;
	let { name, size } = SHOT_LOOKS[look];
	return drawEffectAt(brush, name, { x, y: y - 4 }, { time, turn, size });
}

/** Draws what is in the air, turned to where it goes: arrows and shots with their shadow, and spells. */
export function drawArrows(brush: Brush, { artwork, game, time }: Scene): void {
	let { gear } = game.progress;
	for (let arrow of game.arrows) {
		let turn = Math.atan2(arrow.velocity.y, arrow.velocity.x);
		castShadow(brush, arrow.x, arrow.y + 6, 0.5);
		if (arrow.shot !== undefined) {
			let { hand, weapon } = arrow.shot;
			let isStrong = weapon === "bow" ? arrow.shot.through > 0 : arrow.shot.isFull === true;
			let piece = twoHanderOf(gear) ?? weaponIn(gear, hand);
			let metal = piece === null ? "iron" : metalOf(piece);
			drawMissile(
				brush,
				{ artwork, time },
				{
					x: arrow.x,
					y: arrow.y,
					turn,
					weapon,
					metal,
					isStrong,
					own: piece === null ? null : ownPicture(artwork.arms, piece),
					size: 1 + ((arrow.shot.disc?.wide ?? 1) - 1) * 0.6,
				},
			);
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

/** The rays of a blow struck between two: how many, and how far they start and end, in units. */
const RAYS = { count: 8, from: 6, length: 30 } as const;

/** Draws the rays, long and white at first, which leave from their middle. */
function drawRays(context: CanvasRenderingContext2D, { x, y }: Vector, share: number): void {
	context.fillStyle = "#ffffff";
	for (let ray = 0; ray < RAYS.count; ray++) {
		let angle = ((ray + 0.5) / RAYS.count) * Math.PI * 2;
		for (let far = RAYS.from + share * RAYS.length; far < RAYS.length; far += 1.5) {
			let thick = far < RAYS.length / 2 ? 2 : 1;
			context.fillRect(
				snap(x + Math.cos(angle) * far),
				snap(y + Math.sin(angle) * far),
				thick,
				thick,
			);
		}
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
		if (ring.time < 0) continue;
		let share = ring.time / RING_TIME;
		context.globalAlpha = 1 - share;
		context.fillStyle = ring.paint;
		for (let dot = 0; dot < 24; dot++) {
			let angle = (dot / 24) * Math.PI * 2;
			let radius = 6 + share * (ring.reach ?? 18);
			let x = ring.x + Math.cos(angle) * radius;
			context.fillRect(snap(x), snap(ring.y + Math.sin(angle) * radius), 2, 2);
		}
		if (ring.hasRays === true) drawRays(context, ring, share);
		context.globalAlpha = 1;
	}
}

/** Draws what magic leaves over everything: its bursts, its lines of lightning and the clouds of a storm. */
function drawMagic(brush: Brush, scene: Scene): void {
	let { time } = scene;
	let { context } = brush;
	let { bursts, lines } = aftermathOf(scene);
	for (let { name, since, size, x, y } of bursts) {
		if (!name.startsWith("blow/") && STANDING[name] === undefined)
			drawEffectAt(brush, name, { x, y }, { time: time - since, size });
	}
	for (let { from, isThread = false, since, to } of lines) {
		if (isThread) {
			let at = ({ x, y }: Vector) => ({ x, y: y - 10 });
			drawThread(brush, at(from), at(to), { isLit: true, sag: 0.3, time });
			continue;
		}
		let step = Math.floor(time * 20);
		context.globalAlpha = 1 - ((time - since) / LINE_TIME) * 0.5;
		for (let stroke of lightningBetween([from.x, from.y - 10], [to.x, to.y - 10], step)) {
			context.fillStyle = stroke.color;
			context.fillRect(stroke.x, stroke.y, stroke.width, stroke.height);
		}
		context.globalAlpha = 1;
	}
	drawOver(brush, scene);
}

/** What the character's magic puts in the room, each part at its turn, with the circle of a chant. */
export function spellsOf(brush: Brush, scene: Scene): Standing[] {
	let { game, time } = scene;
	let { chant, field } = game.magic;
	let standing = [
		...carriedBy(brush, scene),
		...field.zones.flatMap((zone) => ZONES[zone.kind].draw(brush, zone)),
		...field.falls.flatMap((fall) => FALLS[fall.kind].draw(brush, fall)),
		...aftermathOf(scene).bursts.flatMap(({ name, since, size, x, y }): Standing[] => {
			let place = STANDING[name];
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
		if (known === undefined || SHINES[name] === null) continue;
		let { element } = known[1];
		let size = needsChant(known[0] as SpellId) ? 1 : 0.8;
		lights.push({ glow: SHINES[name] ?? element, x, y, size });
	}
	for (let { isThread = false, to } of lines) {
		let line = isThread
			? { glow: "threads" as const, size: 0.5 }
			: ({ glow: "lightning", size: 0.8 } as const);
		lights.push({ ...line, x: to.x, y: to.y - 10 });
	}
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
	lights.push(...alliesLights(game), ...carriedLights(scene), ...detailLights(scene));
	lights.push(...throwLights(scene));
	for (let { cast, x, y } of field.bolts) {
		lights.push({ glow: SPELLBOOK[cast.spell].element, x, y, size: 0.6 });
	}
	for (let zone of field.zones) {
		let { cast, half, length, radius, time, x, y } = zone;
		let glow = SPELLBOOK[cast.spell].element;
		let { light } = ZONES[zone.kind];
		if (light !== undefined) {
			lights.push({ glow, ...light(zone) });
			continue;
		}
		let left = Math.min(1, (length - time) / FADES);
		let size = (0.4 + radius / 60) * Math.max(0, left);
		let ends = half.x === 0 && half.y === 0 ? [0] : [-0.8, 0, 0.8];
		for (let end of ends) lights.push({ glow, x: x + half.x * end, y: y + half.y * end - 6, size });
	}
	for (let fall of field.falls) {
		let { x, y } = fall;
		let light = FALLS[fall.kind].light?.(fall) ?? { x, y, size: 0.7 };
		lights.push({ glow: SPELLBOOK[fall.cast.spell].element, ...light });
	}
	return lights.map((light) => ({
		...light,
		size: light.size * (BRANCH_LOOKS[light.glow].reach ?? 1),
	}));
}
