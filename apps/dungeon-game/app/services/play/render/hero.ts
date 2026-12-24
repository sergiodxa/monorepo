/**
 * The character: its body for what it is doing, between what each hand holds behind it and in front of
 * it, the light of its blows, and what is written over it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { SpellElement } from "~/app/services/game/magic/spells";
import type { Gear, Hero } from "~/app/services/game/types";
import type { Artwork } from "~/resources/art/artwork";
import type { Held, Stance } from "~/resources/art/wield";

import { POTION, STONE } from "~/app/services/game/balance";
import { isBurdened } from "~/app/services/game/gear";
import { dodgeTime } from "~/app/services/game/hero";
import { SPELLBOOK } from "~/app/services/game/magic/spells";
import { place, snap } from "~/resources/art/sprite";
import { PULLS } from "~/resources/art/weapons";

import { drawNumber } from "../hud";
import { metalOf } from "../outfit";

import type { Brush, Scene } from "./scene";

import { drawFlash, drawGlint, drawRing, drawTrail } from "./blows";
import { castShadow, hold } from "./brush";
import { settle } from "./settle";
import { shieldPlace, stanceFor } from "./stance";

/** What a hand holds, as it is drawn: the weapon of that hand in its material. */
function pictureOf({ arms }: Artwork, gear: Gear, held: Held, { pull }: Stance) {
	let piece = held.hand === "off" && gear.off?.type === "weapon" ? gear.off : gear.main;
	if (piece === null || piece.weapon === "cestus") return null;
	let metal = metalOf(piece);
	return piece.weapon === "bow" ? arms.bows[metal][pull] : arms.weapons[piece.weapon][metal];
}

/** Draws what the hands hold on one side of the body, with the arrow on the string of a drawn bow. */
function drawArms(brush: Brush, { artwork, game }: Scene, stance: Stance, isFront: boolean): void {
	let { hero, progress } = game;
	let { gear } = progress;
	let shield = gear.off?.type === "shield" && hero.shield > 0 ? gear.off : null;
	let at = shield === null ? null : shieldPlace(hero, stance);
	if (shield !== null && at !== null && at.isFront === isFront) {
		let material = shield.material === "leather" ? "wood" : shield.material;
		hold(brush, artwork.arms.shields[material], {
			x: hero.x + at.x,
			y: hero.y + at.y,
			from: [5, 9],
		});
	}
	for (let held of stance.held.filter((one) => one.isFront === isFront)) {
		let grip = { x: hero.x + held.x, y: hero.y + held.y, turn: held.turn };
		hold(brush, pictureOf(artwork, gear, held, stance), { ...grip, from: held.from });
		if (gear.main?.weapon !== "bow" || stance.pull === "rest") continue;
		let from = [4.5 + PULLS[stance.pull], 2.5] as const;
		hold(brush, artwork.arms.arrows[metalOf(gear.main)], { ...grip, from });
	}
}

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
		place(context, picture, -8, -15);
	} else if (action.kind === "fallen") {
		context.translate(0, -6);
		context.rotate(-Math.PI / 2);
		place(context, picture, -8, -12);
	} else {
		place(context, picture, -8, -24);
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
	let stance = settle(game, stanceFor(game, time), time);
	if (hero.facing === "up" && !stance.isTurning) drawTrail(brush, scene, stance);
	drawArms(brush, scene, stance, false);
	drawFigure(brush, scene, stance);
	if (hero.facing !== "up" && !stance.isTurning) drawTrail(brush, scene, stance);
	drawArms(brush, scene, stance, true);
	for (let { x, y } of stance.fists) {
		place(context, scene.wardrobe.armored.fist, snap(hero.x + x) - 2, snap(hero.y + y) - 2);
	}
	context.restore();
	drawFlash(brush, scene);
	drawGlint(brush, scene, stance);
	context.globalAlpha = 1;
}

/** The color of a chant, by what its spell is made of. */
const CHANT_COLORS: Readonly<Record<SpellElement, string>> = {
	fire: "#f47c2c",
	ice: "#70ccf4",
	lightning: "#fff078",
};

/** The color the bar of a chant stays in for a moment after it is cut. */
const CUT_COLOR = "#ff5a48";

/** A bar over the character for something that takes a while and can be interrupted. */
function drawWait(brush: Brush, hero: Hero, share: number, color: string): void {
	let { context } = brush;
	context.fillStyle = "#1a1624";
	context.fillRect(snap(hero.x) - 8, snap(hero.y) - 31, 16, 4);
	context.fillStyle = color;
	context.fillRect(snap(hero.x) - 7, snap(hero.y) - 30, snap(14 * Math.min(1, share)), 2);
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
		drawNumber(context, `x${hero.combo.hits}`, snap(hero.x) + 9, snap(hero.y) - 30, color);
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
