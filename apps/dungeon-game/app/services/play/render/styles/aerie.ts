/**
 * The wind of the Harpies' Nest in a room, with the straw it has combed and its whistle, the gust of a griffin,
 * and whoever goes up out of sight and comes down on their own shadow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Lane } from "~/app/services/game/styles/aerie/gusts";
import type { Foe, Vector } from "~/app/services/game/types";

import { TILE } from "~/app/services/game/floor";
import { GRIFFIN } from "~/app/services/game/styles/aerie/griffin";
import { areaOf, gustAt, GUSTS, wayOf } from "~/app/services/game/styles/aerie/gusts";
import { scatter } from "~/resources/art/spells/effect";

import type { Brush } from "../scene";

import { nearness } from "../../event-sounds";
import { castShadow } from "../brush";
import { drawCreatureAt, drawEffectAt } from "../studio";

import type { StyleStage } from "./stage";

/** The attacks that go up through the air and come down on a mark. */
const LEAPS: ReadonlySet<string> = new Set(["griffin-dive", "sky-leap"]);

/** The seconds a leap is seen going up for and coming down for, and how high it goes out of sight. */
const LEAP = { up: 0.26, down: 0.2, height: 150 } as const;

/** How many curls of wind go along a lane for each tile of it, while it whistles and while it blows. */
const CURLS = { whistle: 0.35, blow: 1.3, whistleSpeed: 70, blowSpeed: 210 } as const;

/** The name of the tile a lane combs the straw with. */
function combedBy({ along, isBack }: Lane): string {
	if (along === "x") return isBack ? "gust-left" : "gust-right";
	return isBack ? "gust-up" : "gust-down";
}

/** The point of a lane nearest to somebody. */
function closest(lane: Lane, { x, y }: Vector): Vector {
	let { bottom, left, right, top } = areaOf(lane);
	return { x: Math.min(right, Math.max(left, x)), y: Math.min(bottom, Math.max(top, y)) };
}

/** Draws curls of wind that run along a lane. */
function drawCurls(
	brush: Brush,
	lane: Lane,
	{
		clock,
		count,
		opacity,
		speed,
	}: { clock: number; count: number; opacity: number; speed: number },
): void {
	let { bottom, left, right, top } = areaOf(lane);
	let way = wayOf(lane);
	let turn = Math.atan2(way.y, way.x);
	let long = lane.along === "x" ? right - left : bottom - top;
	let wide = GUSTS.wide * TILE - 8;
	for (let index = 0; index < count; index++) {
		let run = (scatter(index, 1) * long + clock * speed * (0.8 + scatter(index, 2) * 0.4)) % long;
		let along = lane.isBack ? long - run : run;
		let across = 4 + ((index * 11 + scatter(index, 3) * 6) % wide);
		let at =
			lane.along === "x"
				? { x: left + along, y: top + across }
				: { x: left + across, y: top + along };
		let ends = Math.min(1, run / 20, (long - run) / 20);
		drawEffectAt(brush, "aerie/wind", at, {
			time: clock + index * 0.13,
			turn,
			opacity: opacity * ends,
			size: 0.8,
		});
	}
}

/** Draws the wind a griffin throws, a fan of curls that goes out from its wings. */
function drawGust(brush: Brush, foe: Foe): void {
	let { action } = foe;
	if (action.kind !== "act" || action.move !== "griffin-gust") return;
	let move = GRIFFIN.species.moves.find(({ id }) => id === "griffin-gust");
	if (move?.kind !== "sweep") return;
	let share = Math.min(1, action.time / action.length);
	let middle = Math.atan2(action.aim.y, action.aim.x);
	for (let index = 0; index < 9; index++) {
		let turn = middle + ((index % 5) / 4 - 0.5) * 2 * move.arc;
		let far = 14 + (move.reach - 14) * Math.min(1, share * 1.2) * (index < 5 ? 1 : 0.62);
		let at = { x: foe.x + Math.cos(turn) * far, y: foe.y - 8 + Math.sin(turn) * far };
		drawEffectAt(brush, "aerie/wind", at, {
			time: action.time + index * 0.1,
			turn,
			opacity: 1 - share * 0.5,
		});
	}
}

/** Draws whoever is up in the air: going up, their shadow while they are out of sight, and coming down on it. */
function drawLeap(brush: Brush, foe: Foe): void {
	let { action, mind } = foe;
	if (action.kind !== "act" || !LEAPS.has(action.move) || mind?.hidden !== true) return;
	let mark = mind.marks.find(({ follows }) => follows);
	if (mark === undefined) return;
	let left = mark.lands - mark.time;
	let share = Math.min(1, mark.time / mark.lands);
	castShadow(brush, mark.x, mark.y, 0.5 + share * 1.1);
	let isRising = mark.time < LEAP.up;
	if (!isRising && left > LEAP.down) return;
	let height = LEAP.height * (isRising ? mark.time / LEAP.up : Math.max(0, left) / LEAP.down);
	let at = isRising ? foe : mark;
	let { context } = brush;
	context.save();
	context.globalAlpha = 1 - (height / LEAP.height) * 0.7;
	drawCreatureAt(
		brush,
		foe,
		{ x: at.x, y: at.y - height },
		{ pose: "attack", frame: 0, size: 1, tone: null, god: null },
	);
	context.restore();
}

/** The detail in a room. */
export const AERIE_STAGE: StyleStage<Lane> = {
	sounds: ["aerie-whistle", "aerie-gust"],
	/** The straw combed the way the wind goes, which tells where it blows and where to. */
	ground(_brush, { laid, put }) {
		let { bottom, left, right, top } = areaOf(laid);
		let tile = combedBy(laid);
		for (let y = top; y < bottom; y += TILE)
			for (let x = left; x < right; x += TILE) put(tile, { x, y });
	},
	/** The first curls while it whistles, and the wind itself. */
	signs(brush, { clock, laid }) {
		let state = gustAt(clock);
		if (state.kind === "still") return;
		let long = laid.to + 1 - laid.from;
		if (state.kind === "whistling") {
			let count = Math.ceil(long * CURLS.whistle * (1 + state.share));
			drawCurls(brush, laid, {
				clock,
				count,
				opacity: 0.3 + state.share * 0.4,
				speed: CURLS.whistleSpeed,
			});
			return;
		}
		drawCurls(brush, laid, {
			clock,
			count: Math.ceil(long * CURLS.blow),
			opacity: Math.min(0.9, (1 - state.share) * 4),
			speed: CURLS.blowSpeed,
		});
	},
	/** The gust of a griffin, and whoever is up in the air. */
	over(brush, _scene, foe) {
		if (foe.species === "griffin") drawGust(brush, foe);
		drawLeap(brush, foe);
	},
	/** The whistle, and the wind as it comes. */
	hear({ hero }, { from, laid, to }) {
		let [before, now] = [gustAt(from), gustAt(to)];
		if (now.kind === before.kind || now.kind === "still") return [];
		let volume = nearness(hero, closest(laid, hero));
		return now.kind === "whistling"
			? [["aerie-whistle", 0.6 * volume]]
			: [["aerie-gust", 0.7 * volume]];
	},
};
