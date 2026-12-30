/**
 * Draws an ally that is the character once more: their body, hair, clothes and paint, with the gear they hold
 * right now, doing what the ally does, in the light of an illusion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ally, Teammate } from "~/app/services/game/allies/state";
import type { Game } from "~/app/services/game/engine";
import type { Hand, Hero, HeroAction } from "~/app/services/game/types";
import type { Fighting } from "~/app/services/game/weapons/moves";

import { handOfTwin, weaponOfTwin } from "~/app/services/game/allies/twin";
import { twoHanderOf, weaponIn } from "~/app/services/game/gear";
import { blowOf, timeOf } from "~/app/services/game/weapons/hands";
import { isShooting, SHOTS } from "~/app/services/game/weapons/moves";
import { place, snap } from "~/resources/art/sprite";

import type { Ghost } from "../ghost";
import type { Brush, Scene } from "../scene";

import { metalOf } from "../../outfit";
import { drawArms } from "../arms";
import { isMoving } from "../creatures";
import { drawGhost } from "../ghost";
import { drawFigure } from "../hero";
import { drawMissile } from "../missiles";
import { stanceFor } from "../stance";

import type { AllyDrawing } from "./drawing";

import { FLASH, placeOf } from "./drawing";

/** The share of a hit a double holds its weapon back at while it prepares it. */
const HELD_BACK = 0.12;

/** How somebody attacks: with what, in which hand, for how long, and with which hit of the chain. */
export interface AttackOf {
	weapon: Fighting;
	hand: Hand;
	windup: number;
	strike: number;
	step?: number;
	isHeavy?: boolean;
}

/** The action of the character that shows somebody else's attack, with the weapon back until it lands. */
export function attackAs(
	{ action }: Pick<Teammate, "action">,
	{ hand, isHeavy = false, step = 0, strike, weapon, windup }: AttackOf,
): HeroAction {
	if (action.kind !== "windup" && action.kind !== "strike") return { kind: "free" };
	let isWaiting = action.kind === "windup";
	let share = Math.min(1, action.time / (isWaiting ? windup : strike));
	if (isShooting(weapon) && isWaiting) {
		let { full } = SHOTS[weapon][isHeavy ? "heavy" : "chain"][0]!.time;
		return { kind: "charge", time: share * full, hand, weapon, isHeavy };
	}
	let swing = { kind: "swing", time: 0, step, struck: new Set<number>(), hand, weapon } as const;
	let whole = timeOf({ ...swing, isHeavy });
	let from = Math.max(HELD_BACK, blowOf({ ...swing, isHeavy })?.edge.from ?? 0);
	let part = isWaiting ? from * share : from + (1 - from) * share;
	return { ...swing, isHeavy, time: whole * part };
}

/** The action of the character that shows what the ally does with the weapon they hold. */
function actionOf({ progress: { gear } }: Scene["game"], ally: Ally): HeroAction {
	let { form, sinceHit } = ally;
	if (sinceHit < FLASH) return { kind: "stagger", time: 0, length: FLASH };
	let { strike, windup } = form;
	return attackAs(ally, { weapon: weaponOfTwin(gear), hand: handOfTwin(gear), windup, strike });
}

/** The character as the ally is now. */
function standingAs({ game, time }: Scene, ally: Ally): Hero {
	let { action, facing, walked } = ally;
	return {
		...game.hero,
		...placeOf(ally, time),
		facing,
		walked,
		action: actionOf(game, ally),
		aim: action.kind === "windup" || action.kind === "strike" ? action.aim : null,
		chain: { right: 0, left: 0, time: 0 },
		guard: null,
		mount: null,
		moving: isMoving(ally, time),
		safe: 0,
	};
}

/** Draws the character once more, where an ally stands. */
function drawTwin(brush: Brush, scene: Scene, ally: Ally, ghost: Ghost): void {
	let { artwork, time, wardrobe } = scene;
	let { progress } = scene.game;
	let hero = standingAs(scene, ally);
	let posing: Pick<Game, "hero" | "progress" | "weaponsAway"> = {
		hero,
		progress,
		weaponsAway: false,
	};
	let stance = stanceFor(posing, time);
	let arming = { arms: artwork.arms, gear: progress.gear, hero, stance };
	drawGhost(brush, hero, ghost, (sheet) => {
		drawArms(sheet, arming, false);
		drawFigure(sheet, { game: posing, wardrobe }, stance);
		drawArms(sheet, arming, true);
		for (let { x, y } of stance.fists) {
			place(sheet.context, wardrobe.armored.fist, snap(hero.x + x) - 2, snap(hero.y + y) - 2);
		}
	});
}

/** How a room draws the character once more, in a light that says which illusion it is. */
export function asTwin(ghostAt: (ally: Ally, time: number) => Ghost): AllyDrawing {
	return {
		tall: 26,
		shadow: 1,
		light: { glow: "illusion", size: 0.3 },
		draw: (brush, scene, ally) => drawTwin(brush, scene, ally, ghostAt(ally, scene.time)),
	};
}

/** What a double lets go of the weapon it shares with the character. */
export const TWIN_SHOT: NonNullable<AllyDrawing["shot"]> = {
	light: { glow: "illusion", size: 0.2 },
	draw: (brush, scene, at) => {
		let { gear } = scene.game.progress;
		let weapon = weaponOfTwin(gear);
		let piece = twoHanderOf(gear) ?? weaponIn(gear, handOfTwin(gear));
		if (!isShooting(weapon) || piece === null) return;
		drawMissile(brush, scene, { ...at, weapon, metal: metalOf(piece) });
	},
};
