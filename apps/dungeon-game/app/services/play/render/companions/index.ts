/**
 * The companions in a room: each one as they look in town, fighting with their own weapon as the character
 * would, on their knees when they cannot go on, with whoever they call and what they shoot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Companion } from "~/app/services/game/allies/state";
import type { SpellElement } from "~/app/services/game/magic/spells";
import type { Hand, Hero, HeroAction, Vector } from "~/app/services/game/types";
import type { View } from "~/resources/art/hero";
import type { Stance } from "~/resources/art/wield";

import { DODGE } from "~/app/services/game/balance";
import { facingOf } from "~/app/services/game/combat";
import { ROLL } from "~/app/services/game/companions/balance";
import { isShooting } from "~/app/services/game/weapons/moves";
import { place, snap } from "~/resources/art/sprite";

import type { SpellLight } from "../magic/drawing";
import type { Brush, Scene, Standing } from "../scene";

import { FLASH, placeOf } from "../allies/drawing";
import { attackAs } from "../allies/twin";
import { drawArms } from "../arms";
import { castShadow, drawBody } from "../brush";
import { isMoving } from "../creatures";
import { drawMissile } from "../missiles";
import { stanceFor } from "../stance";
import { drawEffectAt, toned } from "../studio";

import type { CompanionPictures } from "./pictures";

import { axeIn } from "./axe";
import { drawForerunner } from "./forerunner";
import { drawHelper } from "./helpers";
import { gearOf, picturesOf } from "./pictures";

/** How far the neck of a companion is from the top of their pictures, in units. */
export const NECK = 17;

/** What a mage lets go, by the element of their god, and the light it gives. */
const SPELL_SHOTS: Readonly<Partial<Record<string, { effect: string; glow: SpellElement }>>> = {
	darkness: { effect: "skeleton-mage/flight", glow: "darkness" },
	wind: { effect: "gust/flight", glow: "wind" },
	light: { effect: "ray-of-light/flight", glow: "light" },
};

/** The action of the character that shows what a companion does. */
function actionOf(ally: Companion): HeroAction {
	let { action, form, mate, sinceHit, turn } = ally;
	if (action.kind === "roll") {
		return { kind: "dodge", time: (action.time / ROLL.time) * DODGE.time } as HeroAction;
	}
	if (sinceHit < FLASH) return { kind: "stagger", time: 0, length: FLASH };
	let { offhand, weapon } = mate.style;
	let isPaired = offhand === "twin" && weapon !== "cestus";
	return attackAs(ally, {
		weapon: weapon === "axe" ? "short-sword" : weapon,
		hand: isPaired && turn % 2 === 1 ? "left" : "right",
		windup: mate.isSigning ? form.signature.windup : form.windup,
		strike: form.strike,
		step: weapon === "cestus" ? turn % 2 : 0,
		isHeavy: mate.isSigning,
	});
}

/** The companion as the drawings of the character read one. */
function standingAs({ game, time }: Scene, ally: Companion): Hero {
	let { action, facing, mate, walked } = ally;
	return {
		...game.hero,
		...placeOf(ally, time),
		facing: action.kind === "roll" ? facingOf(action.way) : facing,
		walked,
		action: actionOf(ally),
		aim: action.kind === "windup" || action.kind === "strike" ? action.aim : null,
		chain: { right: 0, left: 0, time: 0 },
		guard: mate.isBraced ? 1 : null,
		shield: mate.style.offhand === "shield" ? 1 : 0,
		moving: isMoving(ally, time),
		safe: 0,
	};
}

/** Draws the body of a companion in a stance, tumbling when they roll. */
function drawFigure(
	brush: Brush,
	{ poses }: CompanionPictures,
	{ hero, isHit, stance }: { hero: Hero; isHit: boolean; stance: Stance },
): void {
	let { context } = brush;
	let picture = toned(poses[stance.pose][stance.view][stance.frame]!, isHit ? "flash" : null);
	context.save();
	context.translate(snap(hero.x), snap(hero.y));
	if (stance.isMirrored) context.scale(-1, 1);
	if (stance.pose === "roll" && hero.action.kind === "dodge") {
		let turn = Math.min(3, Math.floor((hero.action.time / DODGE.time) * 4));
		context.translate(0, -9);
		if (stance.view === "side") context.rotate((turn * Math.PI) / 2);
		else if (turn === 1 || turn === 2) context.scale(1, -1);
		place(context, picture, -12, -19);
	} else drawBody(brush, picture, 0, 0, 1, NECK);
	context.restore();
}

/** Draws a companion on their knees, breathing hard. */
function drawKneeling(brush: Brush, { poses }: CompanionPictures, ally: Companion): void {
	let { context } = brush;
	let { action, facing, x, y } = ally;
	let isSide = facing === "left" || facing === "right";
	let front: View = facing === "up" ? "up" : "down";
	let view: View = isSide ? "side" : front;
	context.save();
	context.translate(snap(x), snap(y));
	if (facing === "left") context.scale(-1, 1);
	let breath = Math.sin(action.time * 5) > 0.3 ? 0.5 : 0;
	drawBody(brush, poses.kneel[view][0]!, 0, breath, 1, NECK);
	context.restore();
}

/** Draws a companion with what they hold. */
function drawCompanion(brush: Brush, scene: Scene, ally: Companion): void {
	let { context } = brush;
	let { who } = ally.mate;
	if (who === "noa") {
		drawForerunner(brush, scene, ally);
		return;
	}
	castShadow(brush, ally.x, ally.y);
	let pictures = picturesOf(who);
	if (pictures === null) {
		let still = scene.artwork.people[who].down[0]!;
		drawBody(brush, still, snap(ally.x), snap(ally.y), 1, NECK);
		return;
	}
	if (ally.action.kind === "kneel") {
		drawKneeling(brush, pictures, ally);
		return;
	}
	let hero = standingAs(scene, ally);
	let gear = gearOf(who);
	let posing = { hero, progress: { ...scene.game.progress, gear }, weaponsAway: false };
	let stance = stanceFor(posing, scene.time);
	let wielded =
		ally.mate.style.weapon === "axe"
			? (hand: Hand) => axeIn(pictures.axes, hand, hero.facing)
			: undefined;
	let arming = { arms: scene.artwork.arms, gear, hero, stance, wielded };
	let blinks =
		ally.safe > 0 && ally.action.kind === "free" && Math.floor(scene.time * 18) % 2 === 0;
	context.save();
	context.globalAlpha *= blinks ? 0.35 : 1;
	drawArms(brush, arming, false);
	drawFigure(brush, pictures, { hero, stance, isHit: ally.sinceHit < FLASH });
	drawArms(brush, arming, true);
	for (let { x, y } of stance.fists) {
		place(context, pictures.fist, snap(hero.x + x) - 2, snap(hero.y + y) - 2);
	}
	context.restore();
	drawGathering(brush, scene, ally);
}

/** Draws the light a mage gathers over their weapon before they let it go. */
function drawGathering(
	brush: Brush,
	{ time }: Scene,
	{ action, form, mate, x, y }: Companion,
): void {
	let shot = SPELL_SHOTS[mate.style.damage];
	if (mate.style.way !== "mage" || action.kind !== "windup" || shot === undefined) return;
	let length = mate.isSigning ? form.signature.windup : form.windup;
	let size = 0.3 + (mate.isSigning ? 1 : 0.7) * Math.min(1, action.time / length);
	drawEffectAt(brush, shot.effect, { x: x + action.aim.x * 10, y: y - 14 }, { time, size });
}

/** A companion and whoever they call, each to draw at its turn. */
export function companionStanding(brush: Brush, scene: Scene, ally: Companion): Standing[] {
	let { helper } = ally.mate;
	let own = { y: ally.y, draw: () => drawCompanion(brush, scene, ally) };
	if (helper === null || ally.action.kind === "kneel") return [own];
	return [own, { y: helper.y, draw: () => drawHelper(brush, scene, ally, helper) }];
}

/** Draws what a companion shot. Whoever a caller sends draws itself. */
export function drawCompanionShot(
	brush: Brush,
	{ artwork, time }: Scene,
	{ mate }: Companion,
	{ isOpener, turn, x, y }: Vector & { turn: number; isOpener: boolean },
): void {
	let { damage, way, weapon } = mate.style;
	if (weapon !== "axe" && isShooting(weapon)) {
		castShadow(brush, x, y + 6, 0.5);
		drawMissile(brush, { artwork, time }, { x, y, turn, weapon, metal: "iron" });
		return;
	}
	let shot = SPELL_SHOTS[damage];
	if (way !== "mage" || shot === undefined) return;
	castShadow(brush, x, y + 6, 0.5);
	drawEffectAt(brush, shot.effect, { x, y }, { time, turn, size: isOpener ? 1.35 : 1 });
}

/** The light a companion carries, warm and small, which keeps them in sight in the dark. */
export function companionLight({ x, y }: Vector): SpellLight {
	return { glow: "fire", size: 0.2, x, y: y - 12 };
}

/** The light of what a companion shot. */
export function companionShotLight({ mate }: Companion, { x, y }: Vector): SpellLight[] {
	let shot = mate.style.way === "mage" ? SPELL_SHOTS[mate.style.damage] : undefined;
	return shot === undefined ? [] : [{ glow: shot.glow, size: 0.5, x, y }];
}
