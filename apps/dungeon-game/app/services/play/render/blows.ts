/**
 * The light of the character's attacks: what a blade leaves behind, the point of a thrust, the ring of
 * a slam on the floor, the flash of the hit that ends a chain, and the glint of a full charge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Hand, Vector } from "~/app/services/game/types";
import type { Artwork } from "~/resources/art/artwork";
import type { Stance } from "~/resources/art/wield";

import { LINK } from "~/app/services/game/balance";
import { FACINGS } from "~/app/services/game/combat";
import { twoHanderOf } from "~/app/services/game/gear";
import { isFinisher } from "~/app/services/game/weapons/chain";
import { blowOf } from "~/app/services/game/weapons/hands";
import { isShooting, MOVES } from "~/app/services/game/weapons/moves";
import { place, sizeOf, snap } from "~/resources/art/sprite";
import { SLAM_AT } from "~/resources/art/wield";

import type { Brush, Scene } from "./scene";

import { actOf, isReady, isStrike, shareOf, stanceFor } from "./stance";

/** How many moments back the light of a blade reaches, and the share of each hit between two of them. */
const TRAIL = { moments: 60, swing: 0.0075, spin: 0.005 } as const;

/** Paints the air a hit cuts, from nothing to its brightest. */
function air(strength: number): string {
	return `rgba(214, 240, 255, ${Math.max(0, strength) * 0.65})`;
}

/** The point at a distance from a hand, along what it holds. */
function along({ turn, x, y }: { turn: number } & Vector, distance: number, aside = 0): Vector {
	let [sin, cos] = [Math.sin(turn), Math.cos(turn)];
	return { x: x + sin * distance + cos * aside, y: y - cos * distance + sin * aside };
}

/** The light behind a blade that sweeps, taken from where the blade was since it stopped being raised. */
function drawArc(brush: Brush, { game, time }: Scene, stance: Stance): void {
	let { hero } = game;
	let { action } = hero;
	if (action.kind !== "swing" && action.kind !== "spin") return;
	let whole = action.time / Math.max(0.01, shareOf(action));
	for (let moment = 0; moment < TRAIL.moments; moment++) {
		let ago = moment * TRAIL[action.kind] * whole;
		if (ago > action.time) return;
		let past = stanceFor(game, time, ago);
		let held = past.held.find(({ hand }) => hand === strikingHand(action.hand, stance));
		if (held === undefined || (past.pose === "heave" && past.frame === 0)) return;
		let faded = moment / TRAIL.moments;
		let length = held.from[1];
		brush.context.fillStyle = air(1 - faded);
		for (let far = length - 7 * (1 - faded) - 1; far < length; far++) {
			let { x, y } = along(held, far);
			brush.context.fillRect(snap(hero.x + x), snap(hero.y + y), 1, 1);
		}
	}
}

/** The hand whose weapon strikes; what fills both is held by the one that is drawn. */
function strikingHand(hand: Hand, { held }: Stance): Hand {
	return held.some((one) => one.hand === hand) ? hand : (held[0]?.hand ?? hand);
}

/** Three lines of light past the point of a thrust, or before a fist. */
function drawPoint(brush: Brush, { game }: Scene, stance: Stance, share: number): void {
	let { hero } = game;
	let { action } = hero;
	if (!isStrike(action) || share > 0.85) return;
	let front = hero.aim ?? FACINGS[hero.facing];
	let fist = {
		x: front.x * 9,
		y: front.y * 5 - 8,
		turn: Math.atan2(front.y, front.x) + Math.PI / 2,
	};
	let held = stance.held.find(({ hand }) => hand === strikingHand(action.hand, stance));
	let grip = held ?? fist;
	let length = held?.from[1] ?? 0;
	for (let aside of [-3, 0, 3]) {
		let reach = aside === 0 ? 5 : 1;
		for (let far = length + reach - 7; far < length + reach; far++) {
			if (aside === 0 && far < length) continue;
			let { x, y } = along(grip, far, aside);
			brush.context.fillStyle = air((1 - share) * (1 - (length + reach - far) / 9));
			brush.context.fillRect(snap(hero.x + x), snap(hero.y + y), 1, 1);
		}
	}
}

/** Draws the light a hit leaves in the air while it moves. */
export function drawTrail(brush: Brush, scene: Scene, stance: Stance): void {
	let { action } = scene.game.hero;
	if (action.kind !== "swing" && action.kind !== "spin") return;
	if (isShooting(action.weapon)) return;
	let act = actOf(action);
	let isPoint = act === "punch" || act === "thrust";
	let isStill = act === "slam" || (act === "heave" && stance.frame === 0);
	if (!isPoint && !isStill) drawArc(brush, scene, stance);
	else if (isPoint && (stance.frame > 0 || act === "punch")) {
		drawPoint(brush, scene, stance, shareOf(action));
	}
}

/** Draws a picture of light by its middle, at some times its size. */
function drawMiddle(
	{ context }: Brush,
	picture: Artwork["strikes"]["ring"][number],
	{ x, y }: Vector,
	size = 1,
): void {
	let { height, width } = sizeOf(picture);
	context.save();
	context.translate(snap(x), snap(y));
	context.scale(size, size);
	place(context, picture, -width / 2, -height / 2);
	context.restore();
}

/**
 * The dust that opens on the floor when something heavy strikes it: before the character for a hit of
 * the chain, and all around for the charged one.
 */
export function drawRing(brush: Brush, { artwork, game }: Scene): void {
	let { hero } = game;
	let { action } = hero;
	if (action.kind !== "swing" && action.kind !== "spin") return;
	if (actOf(action) !== "slam") return;
	let since = (shareOf(action) - SLAM_AT.ground) / (1 - SLAM_AT.ground);
	let { ring } = artwork.strikes;
	let picture = ring[Math.floor(since * ring.length)];
	if (since < 0 || picture === undefined) return;
	let { x, y } = FACINGS[hero.facing];
	let away = action.kind === "spin" ? 6 : 16;
	drawMiddle(
		brush,
		picture,
		{ x: hero.x + x * away, y: hero.y + y * away },
		action.kind === "spin" ? 2 : 1,
	);
}

/** The star that bursts on the foe that the last hit of a chain, or a charged one, has landed on. */
export function drawFlash(brush: Brush, { artwork, game }: Scene): void {
	let { hero, room } = game;
	let { action } = hero;
	if (action.kind !== "swing" && action.kind !== "spin") return;
	if (isShooting(action.weapon) || action.struck.size === 0) return;
	if (action.kind === "swing" && !isFinisher(action.weapon, action.step)) return;
	let blow = action.kind === "swing" ? blowOf(action) : MOVES[action.weapon].charged;
	if (blow === null) return;
	let { flash } = artwork.strikes;
	let picture = flash[Math.floor(((shareOf(action) - blow.edge.from) / 0.5) * flash.length)];
	if (picture === undefined) return;
	let { struck } = action;
	let foe = room.foes.find(({ id }) => struck.has(id));
	let { x, y } = hero.aim ?? FACINGS[hero.facing];
	let front = { x: hero.x + x * blow.reach * 0.7, y: hero.y + y * blow.reach * 0.7 };
	let at = foe ?? front;
	drawMiddle(brush, picture, { x: at.x, y: at.y - 10 });
}

/** The point of what a hand strikes with, from the character's feet: a blade's, a bow's or a fist's. */
function pointOf({ hero, progress }: Scene["game"], stance: Stance, hand: Hand): Vector {
	let held = stance.held.find((one) => one.hand === strikingHand(hand, stance));
	let front = FACINGS[hero.facing];
	if (held === undefined) return { x: front.x * 9, y: front.y * 5 - 8 };
	if (twoHanderOf(progress.gear)?.weapon !== "bow") return along(held, held.from[1] - 1);
	return along({ ...held, turn: held.turn + Math.PI / 2 }, 6);
}

/** The glint at the point of what is charged, once it is ready to be let go. */
export function drawGlint(brush: Brush, { game, time }: Scene, stance: Stance): void {
	let { hero } = game;
	let { action } = hero;
	if (action.kind !== "charge" || !isReady(hero) || Math.floor(time * 12) % 2 !== 0) return;
	let point = pointOf(game, stance, action.hand);
	brush.context.fillStyle = "#ffffff";
	brush.context.fillRect(snap(hero.x + point.x) - 1, snap(hero.y + point.y) - 1, 3, 3);
}

/** The flash of a link: how far its star reaches, its color around a white middle, and its dark edge. */
const STAR = { reach: 9, paint: "#ffe27a", edge: "#1a1624" } as const;

/**
 * The flash of a weapon whose finisher can be linked: its blade in white, and a star at its point that
 * closes as the time to press runs out. The dark edge keeps it clear over bright ground on a small screen.
 */
export function drawLink(brush: Brush, { game }: Scene, stance: Stance): void {
	let { hero, progress } = game;
	let { link } = hero;
	if (!link) return;
	let { context } = brush;
	let held = stance.held.find((one) => one.hand === strikingHand(link.hand, stance));
	if (held !== undefined && twoHanderOf(progress.gear)?.weapon !== "bow") {
		context.fillStyle = "#ffffff";
		for (let far = 2; far < held.from[1]; far++) {
			let { x, y } = along(held, far);
			context.fillRect(snap(hero.x + x) - 1, snap(hero.y + y) - 1, 2, 2);
		}
	}
	let point = pointOf(game, stance, link.hand);
	let [x, y] = [snap(hero.x + point.x), snap(hero.y + point.y)];
	let reach = 3 + Math.round((STAR.reach - 3) * Math.min(1, link.time / LINK.window));
	let cross = (arm: number, half: number) => {
		context.fillRect(x - arm, y - half, arm * 2 + 1, half * 2 + 1);
		context.fillRect(x - half, y - arm, half * 2 + 1, arm * 2 + 1);
	};
	context.fillStyle = STAR.edge;
	cross(reach + 1, 1);
	cross(3, 3);
	context.fillStyle = STAR.paint;
	cross(reach, 0);
	cross(2, 2);
	context.fillStyle = "#ffffff";
	cross(Math.max(2, reach - 3), 0);
	cross(1, 1);
}

/** The seconds a foe has to stand open to be stunned, longer than what a plain hit leaves it. */
const STUNNED = 0.6;

/** Whether a blow left a foe standing open for a while. */
export function isStunned({ action }: Foe): boolean {
	return action.kind === "stagger" && action.length >= STUNNED;
}

/** Draws the stars that turn over the head of a stunned foe, at the height of that head. */
export function drawStars(brush: Brush, scene: Scene, { x, y }: Foe, tall: number): void {
	let { stars } = scene.artwork.strikes;
	let picture = stars[Math.floor(scene.time * 10) % stars.length]!;
	drawMiddle(brush, picture, { x, y: y - tall });
}
