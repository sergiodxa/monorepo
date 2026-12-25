/**
 * The character: its body for what it is doing, between what each hand holds behind it and in front of
 * it, the light of its blows, and what is written over it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { SpellElement } from "~/app/services/game/magic/spells";
import type { Hero } from "~/app/services/game/types";
import type { Stance } from "~/resources/art/wield";

import { POTION, STONE } from "~/app/services/game/balance";
import { isBurdened } from "~/app/services/game/gear";
import { dodgeTime } from "~/app/services/game/hero";
import { SPELLBOOK } from "~/app/services/game/magic/spells";
import { place, snap } from "~/resources/art/sprite";

import { drawNumber } from "../hud";

import type { Brush, Scene } from "./scene";

import { drawArms } from "./arms";
import { drawFlash, drawGlint, drawLink, drawRing, drawTrail } from "./blows";
import { castShadow, drawBody } from "./brush";
import { settle } from "./settle";
import { stanceFor } from "./stance";

/** How far the neck of the character is from the top of its pictures, in units. */
const NECK = 13;

/** How many times its size the character is curled up in a roll with a giant head. */
const TUMBLE = 1.25;

/** How much higher what is written over the character goes over a giant head, in units. */
const OVER_GIANT = 7;

/** Draws the body of a character on its feet, tumbling through a roll or lying where it fell. */
function drawFigure(brush: Brush, scene: Scene, stance: Stance): void {
	let { game, wardrobe } = scene;
	let { hero } = game;
	let { action } = hero;
	let { context } = brush;
	let struck = action.kind === "stagger" && action.time < 0.09;
	let pictures = struck ? wardrobe.flash : wardrobe.armored;
	let picture = pictures[stance.pose][stance.view][stance.frame]!;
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
		place(context, picture, -8, -15);
	} else if (action.kind === "fallen") {
		context.translate(0, -6);
		context.rotate(-Math.PI / 2);
		drawBody(brush, picture, 0, 12, 1, NECK);
	} else {
		drawBody(brush, picture, 0, 0, 1, NECK);
	}
	context.restore();
}

/** How high a short step lifts the character, for one too heavy to roll. */
function hopOf(game: Game): number {
	let { action } = game.hero;
	if (action.kind !== "dodge" || !isBurdened(game.progress.gear)) return 0;
	return Math.sin(Math.min(1, action.time / dodgeTime(game)) * Math.PI) * 3;
}

/** Draws the character between the gear behind it and the gear in front, with the light of its blows. */
export function drawHero(brush: Brush, scene: Scene): void {
	let { game, time } = scene;
	let { hero } = game;
	let { action } = hero;
	let { context } = brush;
	castShadow(brush, hero.x, hero.y);
	drawRing(brush, scene);
	let blinks = hero.safe > 0 && action.kind !== "stagger" && Math.floor(time * 18) % 2 === 0;
	context.globalAlpha = blinks ? 0.35 : 1;
	context.save();
	context.translate(0, -snap(hopOf(game)));
	let stance = settle(game, stanceFor(game, time));
	if (hero.facing === "up" && !stance.isTurning) drawTrail(brush, scene, stance);
	let arming = { arms: scene.artwork.arms, gear: game.progress.gear, hero, stance };
	drawArms(brush, arming, false);
	drawFigure(brush, scene, stance);
	if (hero.facing !== "up" && !stance.isTurning) drawTrail(brush, scene, stance);
	drawArms(brush, arming, true);
	for (let { x, y } of stance.fists) {
		place(context, scene.wardrobe.armored.fist, snap(hero.x + x) - 2, snap(hero.y + y) - 2);
	}
	context.restore();
	drawFlash(brush, scene);
	drawGlint(brush, scene, stance);
	drawLink(brush, scene, stance);
	context.globalAlpha = 1;
}

/** The color of a chant, by what its spell is made of. */
const CHANT_COLORS: Readonly<Record<SpellElement, string>> = {
	fire: "#f47c2c",
	ice: "#70ccf4",
	lightning: "#fff078",
	wind: "#84e8b8",
	earth: "#dcb888",
	light: "#fff8d0",
	darkness: "#e880f0",
	necromancy: "#90ffd8",
};

/** The color the bar of a chant stays in for a moment after it is cut. */
const CUT_COLOR = "#ff5a48";

/** A bar over the character for something that takes a while and can be interrupted. */
function drawWait(brush: Brush, hero: Hero, share: number, color: string): void {
	let { context } = brush;
	let top = snap(hero.y) - 31 - (brush.isGiant ? OVER_GIANT : 0);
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
		drawNumber(context, `x${hero.combo.hits}`, snap(hero.x) + side, snap(hero.y) - 30, color);
	}
	let { action } = hero;
	if (action.kind === "drink") drawWait(brush, hero, action.time / POTION.time, "#60d880");
	let { chant } = game.magic;
	if (chant !== null) {
		let color = CHANT_COLORS[SPELLBOOK[chant.spell].element];
		drawWait(brush, hero, chant.time / chant.length, color);
	} else if (signs.cut !== null) drawWait(brush, hero, signs.cut.share, CUT_COLOR);
	if (action.kind === "recall") {
		drawWait(brush, hero, action.time / STONE.time, "#b898f0");
		drawRunes(brush, hero, action.time);
	}
}
