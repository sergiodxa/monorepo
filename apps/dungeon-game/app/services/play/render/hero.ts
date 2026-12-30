/**
 * The character: its body for what it is doing, between what each hand holds behind it and in front of
 * it, the light of its blows, and what is written over it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Hero } from "~/app/services/game/types";
import type { Picture } from "~/resources/art/sprite";
import type { Stance } from "~/resources/art/wield";

import { DRINK_TIME, STONE } from "~/app/services/game/balance";
import { isBurdened } from "~/app/services/game/gear";
import { dodgeTime } from "~/app/services/game/hero";
import { boonOf, isEnchanted } from "~/app/services/game/magic/boons";
import { SPELLBOOK } from "~/app/services/game/magic/spells";
import { POTION_COLORS } from "~/resources/art/gear";
import { BRANCH_LOOKS } from "~/resources/art/spells/looks/index";
import { place, sizeOf, snap } from "~/resources/art/sprite";

import { drawNumber } from "../hud";

import type { Ghost } from "./ghost";
import type { Ride } from "./mount";
import type { Brush, Scene } from "./scene";
import type { Posing } from "./stance";

import { drawArms } from "./arms";
import { drawFlash, drawGlint, drawLink, drawRing, drawTrail } from "./blows";
import { castShadow, drawBody } from "./brush";
import { drawGhost } from "./ghost";
import { drawMount, drawSaddle, heightOf, rideOf } from "./mount";
import { settle } from "./settle";
import { stanceFor } from "./stance";
import { toned } from "./studio";

/** How far the neck of the character is from the top of its pictures, in units. */
const NECK = 13;

/** How tall the figure is without what stands over its head, in units. */
const FIGURE = 24;

/** How many times its size the character is curled up in a roll with a giant head. */
const TUMBLE = 1.25;

/** How much higher what is written over the character goes over a giant head, in units. */
const OVER_GIANT = 7;

/** Draws the body of a character on its feet, tumbling through a roll or lying where it fell. */
export function drawFigure(
	brush: Brush,
	{ game, wardrobe }: Pick<Scene, "wardrobe"> & { game: Posing },
	stance: Stance,
	isSeated = false,
): void {
	let { hero } = game;
	let { action } = hero;
	let { context } = brush;
	let struck = action.kind === "stagger" && action.time < 0.09;
	let pictures = struck ? wardrobe.flash : wardrobe.armored;
	let shown = (isSeated ? pictures.seated : pictures)[stance.pose][stance.view][stance.frame]!;
	let isHard = !struck && boonOf(hero, "hard-skin") !== null;
	let neck = NECK + sizeOf(shown).height - FIGURE;
	let picture = toned(shown, isHard ? "hardened" : null);
	context.save();
	context.translate(snap(hero.x), snap(hero.y));
	if (stance.isMirrored) context.scale(-1, 1);
	if (stance.pose === "roll") {
		let time = action.kind === "dodge" ? action.time : 0;
		let turn = Math.min(3, Math.floor((time / dodgeTime(game)) * 4));
		context.translate(0, -9);
		if (stance.view === "side") context.rotate((turn * Math.PI) / 2);
		else if (turn === 1 || turn === 2) context.scale(1, -1);
		if (brush.isGiant) context.scale(TUMBLE, TUMBLE);
		let { height, width } = sizeOf(picture);
		place(context, picture, -width / 2, FIGURE - 15 - height);
	} else if (action.kind === "fallen") {
		context.translate(0, -6);
		context.rotate(-Math.PI / 2);
		drawBody(brush, picture, 0, 12, 1, neck);
	} else {
		drawBody(brush, picture, 0, 0, 1, neck);
	}
	context.restore();
}

/** How large the shadow is: that of the character, or that of the animal under them, longer from the side. */
function shadowOf(ride: Ride | null): number {
	if (ride === null) return 1;
	return ride.view === "side" ? 1.9 : 1.35;
}

/** How high a short step lifts the character, for one too heavy to roll. */
function hopOf(game: Game): number {
	let { action } = game.hero;
	if (action.kind !== "dodge" || !isBurdened(game.progress.gear)) return 0;
	return Math.sin(Math.min(1, action.time / dodgeTime(game)) * Math.PI) * 3;
}

/** The seconds before an invisibility ends in which the character flickers. */
const SHOWING = 1.5;

/**
 * How the character is drawn while no foe sees them, or null: half clear with a bright edge, so whoever plays
 * never loses them, and flickering as it is about to end.
 */
function veilOf({ veil }: Hero, time: number): Ghost | null {
	if (veil === undefined || veil === null) return null;
	let isShowing = veil.left < SHOWING && Math.floor(time * 10) % 2 === 0;
	return { edge: "#c8fff4", wash: "#c8f4ff", strength: 0.35, opacity: isShowing ? 0.9 : 0.55 };
}

/** Draws the character between the gear behind it and the gear in front, with the light of its blows. */
export function drawHero(brush: Brush, scene: Scene): void {
	let { game, time } = scene;
	let { hero } = game;
	let { action } = hero;
	let { context } = brush;
	let ride = rideOf(game, scene.wardrobe);
	context.save();
	context.translate(ride?.aside ?? 0, 0);
	castShadow(brush, hero.x, hero.y, shadowOf(ride));
	drawRing(brush, scene);
	let blinks = hero.safe > 0 && action.kind !== "stagger" && Math.floor(time * 18) % 2 === 0;
	context.globalAlpha = blinks ? 0.35 : 1;
	context.save();
	context.translate(0, -snap(ride?.leap ?? hopOf(game)));
	let stance = settle(game, stanceFor(game, time));
	if (hero.facing === "up" && !stance.isTurning) drawTrail(brush, scene, stance);
	let isLit = isEnchanted(hero) && (scene.effects.calm || Math.floor(time * 6) % 3 !== 0);
	let tone = (picture: Picture) => toned(picture, isLit ? "forged" : null);
	let arming = { arms: scene.artwork.arms, gear: game.progress.gear, hero, stance, tone };
	let draw = (to: Brush) => {
		if (ride !== null) {
			drawMount(to, hero, ride);
			to.context.save();
			to.context.translate(ride.seat.x, ride.seat.y);
		}
		drawArms(to, arming, false);
		drawFigure(to, scene, stance, ride !== null);
		if (ride !== null) drawSaddle(to, hero, ride);
		if (hero.facing !== "up" && !stance.isTurning) drawTrail(to, scene, stance);
		drawArms(to, arming, true);
		for (let { x, y } of stance.fists) {
			place(to.context, scene.wardrobe.armored.fist, snap(hero.x + x) - 2, snap(hero.y + y) - 2);
		}
		if (ride !== null) to.context.restore();
	};
	let veil = veilOf(hero, time);
	if (veil === null) draw(brush);
	else drawGhost(brush, hero, veil, draw);
	context.restore();
	drawFlash(brush, scene);
	context.save();
	if (ride !== null) context.translate(ride.seat.x, ride.seat.y);
	drawGlint(brush, scene, stance);
	drawLink(brush, scene, stance);
	context.restore();
	context.restore();
	context.globalAlpha = 1;
}

/** The color the bar of a chant stays in for a moment after it is cut. */
const CUT_COLOR = "#ff5a48";

/** A bar over the character for something that takes a while and can be interrupted. */
function drawWait(brush: Brush, hero: Hero, share: number, color: string): void {
	let { context } = brush;
	let top = snap(hero.y) - 31 - heightOf(hero) - (brush.isGiant ? OVER_GIANT : 0);
	context.fillStyle = "#1a1624";
	context.fillRect(snap(hero.x) - 8, top, 16, 4);
	context.fillStyle = color;
	context.fillRect(snap(hero.x) - 7, top + 1, snap(14 * Math.min(1, share)), 2);
}

/** The light of a return stone: sparks that climb around the character, more as it is about to work. */
function drawRunes(brush: Brush, hero: Hero, time: number): void {
	let { context } = brush;
	let count = 5 + Math.floor((time / STONE.time) * 9);
	for (let spark = 0; spark < count; spark++) {
		let climb = (time * 0.9 + spark * 0.37) % 1;
		let turn = spark * 2.4 + time * 2;
		let x = snap(hero.x + Math.cos(turn) * 10);
		let y = snap(hero.y + Math.sin(turn) * 3 - climb * 26);
		context.globalAlpha = 1 - climb;
		context.fillStyle = spark % 3 === 0 ? "#c8fff0" : "#b898f0";
		context.fillRect(x, y, 1, 2);
	}
	context.globalAlpha = 1;
}

/** Writes the combo and the progress of a drink or of a return stone over the character. */
export function drawHeroSigns(brush: Brush, { game, signs }: Scene): void {
	let { context } = brush;
	let { hero } = game;
	if (hero.combo.hits > 1) {
		let color = hero.combo.hits >= 5 ? "#ffd35a" : "#ffffff";
		let side = brush.isGiant ? 13 : 9;
		drawNumber(
			context,
			`x${hero.combo.hits}`,
			snap(hero.x) + side,
			snap(hero.y) - 30 - heightOf(hero),
			color,
		);
	}
	let { action } = hero;
	if (action.kind === "drink") {
		let { potion, time } = action;
		drawWait(brush, hero, time / DRINK_TIME[potion], POTION_COLORS[potion][0]);
	}
	let { chant } = game.magic;
	if (chant !== null) {
		let color = BRANCH_LOOKS[SPELLBOOK[chant.spell].element].chant;
		drawWait(brush, hero, chant.time / chant.length, color);
	} else if (signs.cut !== null) drawWait(brush, hero, signs.cut.share, CUT_COLOR);
	if (action.kind === "recall") {
		drawWait(brush, hero, action.time / STONE.time, "#b898f0");
		drawRunes(brush, hero, action.time);
	}
}
