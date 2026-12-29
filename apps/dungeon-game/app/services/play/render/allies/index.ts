/**
 * The allies a spell calls, in a room: how each comes out of the ground, what it throws, its light and the
 * bar of its life for a while after a hit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyData } from "~/app/services/game/allies/ally";
import type { AllyKind } from "~/app/services/game/allies/kinds/index";
import type { Ally, Teammate } from "~/app/services/game/allies/state";

import { ALLY_TIMES } from "~/app/services/game/allies/balance";
import { ALLIES } from "~/app/services/game/allies/kinds/index";
import { spreadOf } from "~/app/services/game/allies/presence";
import { isInHiding } from "~/app/services/game/allies/state";
import { snap } from "~/resources/art/sprite";

import type { SpellLight } from "../magic/drawing";
import type { Brush, Scene, Standing } from "../scene";

import { castShadow } from "../brush";
import { drawEscorted } from "../companions/escorted";
import {
	companionLight,
	companionShotLight,
	companionStanding,
	drawCompanionShot,
} from "../companions/index";
import { drawGlint, drawOpenings } from "../companions/signs";
import { FLOOR } from "../marks";
import { drawEffectAt } from "../studio";

import type { AllyDrawing } from "./drawing";

import { AIR_ELEMENTAL_DRAWING } from "./air-elemental";
import { ARCHER_DRAWING } from "./archer";
import { BEAR_DRAWING } from "./bear";
import { CASTOR_DRAWING } from "./castor";
import { CYCLOPS_DRAWING } from "./cyclops";
import { DECOY_DRAWING } from "./decoy";
import { DOUBLE_DRAWING } from "./double";
import { ENERGY_SPIRIT_DRAWING } from "./energy-spirit";
import { FIRE_ELEMENTAL_DRAWING } from "./fire-elemental";
import { GIANT_SPIDER_DRAWING } from "./giant-spider";
import { GOLEM_DRAWING } from "./golem";
import { HAWK_DRAWING } from "./hawk";
import { ICE_ELEMENTAL_DRAWING } from "./ice-elemental";
import { IRON_BEAST_DRAWING } from "./iron-beast";
import { LIGHT_ELEMENTAL_DRAWING } from "./light-elemental";
import { LIVING_ARMOR_DRAWING } from "./living-armor";
import { LLAMA_DRAWING } from "./llama";
import { MAGE_DRAWING } from "./mage";
import { MARBLE_WARRIOR_DRAWING } from "./marble-warrior";
import { RAISED_DRAWING } from "./raised";
import { SHADOW_DRAWING } from "./shadow";
import { STAG_DRAWING } from "./stag";
import { STANDARD_BEARER_DRAWING } from "./standard-bearer";
import { THUNDER_ELEMENTAL_DRAWING } from "./thunder-elemental";
import { VALKYRIE_DRAWING } from "./valkyrie";
import { WARRIOR_DRAWING } from "./warrior";
import { WINGED_MESSENGER_DRAWING } from "./winged-messenger";
import { WOLF_DRAWING } from "./wolf";

/** The allies by name. */
export const ALLY_DRAWINGS: { readonly [Kind in AllyKind]: AllyDrawing } = {
	warrior: WARRIOR_DRAWING,
	archer: ARCHER_DRAWING,
	mage: MAGE_DRAWING,
	golem: GOLEM_DRAWING,
	"fire-elemental": FIRE_ELEMENTAL_DRAWING,
	"ice-elemental": ICE_ELEMENTAL_DRAWING,
	"thunder-elemental": THUNDER_ELEMENTAL_DRAWING,
	"air-elemental": AIR_ELEMENTAL_DRAWING,
	"light-elemental": LIGHT_ELEMENTAL_DRAWING,
	shadow: SHADOW_DRAWING,
	raised: RAISED_DRAWING,
	wolf: WOLF_DRAWING,
	hawk: HAWK_DRAWING,
	bear: BEAR_DRAWING,
	stag: STAG_DRAWING,
	valkyrie: VALKYRIE_DRAWING,
	decoy: DECOY_DRAWING,
	double: DOUBLE_DRAWING,
	"living-armor": LIVING_ARMOR_DRAWING,
	cyclops: CYCLOPS_DRAWING,
	"giant-spider": GIANT_SPIDER_DRAWING,
	"winged-messenger": WINGED_MESSENGER_DRAWING,
	"standard-bearer": STANDARD_BEARER_DRAWING,
	"marble-warrior": MARBLE_WARRIOR_DRAWING,
	castor: CASTOR_DRAWING,
	llama: LLAMA_DRAWING,
	"energy-spirit": ENERGY_SPIRIT_DRAWING,
	"iron-beast": IRON_BEAST_DRAWING,
};

/** The size of the bar of life over an ally, in units, and the colors of its light and its edge. */
const BAR = { width: 14, height: 3, full: "#58e8c0", low: "#f0b050", edge: "#0e2228" } as const;

/** How high the top of a companion is over their feet, in units. */
const COMPANION_TALL = 26;

/** How much of an ally out of sight shows, which is enough for whoever called it to follow it. */
const VEILED = 0.38;

/** How high over its place an ally that comes from the air appears, in units. */
const FALLS = 90;

/** The size of a cub beside whoever it was born of. */
const CUB = 0.6;

/** Draws an ally, or the part of it that is already out of the ground. */
function drawAlly(brush: Brush, scene: Scene, ally: Ally): void {
	let { context } = brush;
	let { action, kind, x, y } = ally;
	let { comesFrom = "ground", draw, shadow, tall } = ALLY_DRAWINGS[kind];
	let share = action.kind === "rise" ? Math.min(1, action.time / ALLY_TIMES.rise) : 1;
	if (!isInHiding(ally)) castShadow(brush, x, y, shadow * share * (ally.isCub === true ? CUB : 1));
	context.save();
	if (isInHiding(ally)) context.globalAlpha = VEILED;
	if (share < 1 && comesFrom === "air") context.translate(0, -snap((1 - share) ** 2 * FALLS));
	else if (share < 1) {
		context.beginPath();
		context.rect(snap(x) - 40, snap(y) - 60, 80, 61);
		context.clip();
		context.translate(0, snap((1 - share) ** 2 * tall));
	}
	if (ally.isCub === true) {
		context.translate(snap(x), snap(y));
		context.scale(CUB, CUB);
		context.translate(-snap(x), -snap(y));
	}
	draw(brush, scene, ally);
	context.restore();
}

/** How embers show: the seconds they take to go out, the light of one, and how many share each light. */
const EMBERS = { fades: 0.8, light: 0.22, each: 3 } as const;

/** How much an ember or a rune still glows, from 0 to 1. */
function glowOf(kind: AllyKind, time: number): number {
	let { rune, trail }: AllyData = ALLIES[kind];
	let lasts = trail?.lasts ?? rune?.lasts ?? 0;
	return Math.min(1, Math.max(0, (lasts - time) / EMBERS.fades));
}

/** The embers an ally has left on the floor, or the rune it wrote there. */
function embersOf(brush: Brush, { kind, embers }: Ally): Standing[] {
	let name = `${ALLIES[kind].spell}/embers`;
	return embers.map((ember) => ({
		y: FLOOR,
		draw: () => {
			let opacity = glowOf(kind, ember.time);
			void drawEffectAt(brush, name, ember, { time: ember.time + ember.x, opacity });
		},
	}));
}

/**
 * What an ally's nature shows on the floor, as far as it reaches: frost all the time, which grows as it
 * rises, and wind while it gathers foes for a blow.
 */
function auraOf(brush: Brush, { time }: Scene, ally: Ally): Standing[] {
	let { chill, gathers, spell } = ALLIES[ally.kind];
	let { kind, time: since } = ally.action;
	let spread = chill ?? (kind === "windup" ? gathers : undefined);
	if (spread === undefined) return [];
	let share = kind === "rise" ? Math.min(1, since / ALLY_TIMES.rise) : 1;
	let size = (spreadOf(ally, spread) / spread.radius) * share;
	let draw = () => void drawEffectAt(brush, `${spell}/aura`, ally, { time, size });
	return [{ y: FLOOR, draw }];
}

/** One of those beside the character, with whatever goes with them, each to draw at its turn. */
function standingOf(brush: Brush, scene: Scene, ally: Teammate): Standing[] {
	switch (ally.kind) {
		case "companion":
			return companionStanding(brush, scene, ally);
		case "escorted":
			return [{ y: ally.y, draw: () => drawEscorted(brush, scene, ally) }];
		default:
			return [
				{ y: ally.y, draw: () => drawAlly(brush, scene, ally) },
				...embersOf(brush, ally),
				...auraOf(brush, scene, ally),
			];
	}
}

/** Whoever is beside the character and what they leave on the floor, each to draw at its turn. */
export function alliesOf(brush: Brush, scene: Scene): Standing[] {
	return scene.game.allies.flatMap((ally) => standingOf(brush, scene, ally));
}

/** Draws what the allies shot, with its shadow under it. */
export function drawDarts(brush: Brush, scene: Scene): void {
	for (let { isOpener = false, owner, velocity, x, y } of scene.game.darts) {
		let turn = Math.atan2(velocity.y, velocity.x);
		if (owner.kind === "escorted") continue;
		if (owner.kind === "companion") {
			drawCompanionShot(brush, scene, owner, { x, y, turn, isOpener });
			continue;
		}
		castShadow(brush, x, y + 6, 0.5);
		ALLY_DRAWINGS[owner.kind].shot?.draw(brush, scene, { x, y, turn, look: owner.form.shot?.look });
	}
}

/** The light of each ally, of each dart and of what they leave burning, which keeps them in sight in the dark. */
export function alliesLights({ allies, darts }: Scene["game"]): SpellLight[] {
	let eyes = allies.map((ally) => {
		if (ally.mate !== null) return companionLight(ally);
		let { kind, x, y } = ally;
		let { glow, high = 12, size } = ALLY_DRAWINGS[kind].light;
		return { glow, size, x, y: y - high };
	});
	let thrown = darts.flatMap(({ owner, x, y }) => {
		if (owner.kind === "escorted") return [];
		if (owner.kind === "companion") return companionShotLight(owner, { x, y });
		let { shot } = ALLY_DRAWINGS[owner.kind];
		return shot === undefined ? [] : [{ ...shot.light, x, y }];
	});
	let called = allies.filter((ally): ally is Ally => ally.mate === null);
	let left = called.flatMap(({ embers, kind }) =>
		embers
			.filter((_, index) => index % EMBERS.each === 0)
			.map(({ time, x, y }) => {
				let { glow } = ALLY_DRAWINGS[kind].light;
				return { glow, x, y, size: EMBERS.light * glowOf(kind, time) };
			}),
	);
	return [...eyes, ...thrown, ...left];
}

/** Draws over the dark the life of each ally that was hit a moment ago or has little left. */
export function drawAllySigns(brush: Brush, scene: Scene): void {
	let { context } = brush;
	drawOpenings(brush, scene);
	for (let ally of scene.game.allies) {
		let { life, sinceHit, x, y } = ally;
		if (ally.kind === "companion") drawGlint(brush, ally);
		if (ally.action.kind === "kneel") continue;
		let tall = ally.mate === null ? ALLY_DRAWINGS[ally.kind].tall : COMPANION_TALL;
		let isLow = life < 0.35;
		if (life >= 1 || (sinceHit > ALLY_TIMES.bar && !isLow)) continue;
		let { edge, full, height, low, width } = BAR;
		let [left, top] = [snap(x - width / 2), snap(y - tall - 6)];
		let filled = Math.max(0.5, snap((width - 1) * life));
		context.fillStyle = edge;
		context.fillRect(left, top, width, height);
		context.fillStyle = isLow ? low : full;
		context.fillRect(left + 0.5, top + 0.5, filled, height - 1);
	}
}
