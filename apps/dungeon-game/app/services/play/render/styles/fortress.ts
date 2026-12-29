/**
 * How the detail of the Orc Fortress shows in a room: braziers that light it until a blow topples them, the coals on their way
 * to where they will burn, and the stars around the head of a cyclops that cannot see.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Braziers } from "~/app/services/game/styles/fortress/braziers";
import type { Facing, Vector } from "~/app/services/game/types";

import { mindOf } from "~/app/services/game/foes/mind";
import { BRAZIERS, embersOf, fallenIn, fallOf } from "~/app/services/game/styles/fortress/braziers";
import { COMMON_CYCLOPS } from "~/resources/art/styles/fortress/common-cyclops";

import type { Sound } from "../../event-sounds";
import type { SpellLight } from "../magic/drawing";
import type { Brush, Standing } from "../scene";

import { nearness } from "../../event-sounds";
import { drawEffectAt } from "../studio";

import type { StyleStage } from "./stage";

/** The light of a brazier that stands and of each patch of embers, as shares of that of a fire. */
const SHINE = { whole: 0.72, embers: 0.4 } as const;

/** The seconds a patch of embers takes to die, and how high its coals fly. */
const EMBERS = { lasts: 0.5, high: 16 } as const;

/** The second after a brazier fell that a patch of its embers catches fire on. */
function landsAt(patch: number): number {
	return BRAZIERS.warning + patch * BRAZIERS.gap;
}

/** The coals of a brazier that has just fallen: each in the air, and then burning where it lands. */
function drawEmbers(
	brush: Brush,
	{ at, since, way }: { at: Vector; since: number; way: Facing },
): Standing[] {
	return embersOf(at, way).flatMap((place, patch): Standing[] => {
		let lands = landsAt(patch);
		if (since >= lands + EMBERS.lasts) return [];
		if (since >= lands) {
			let time = since - lands;
			return [
				{ y: place.y, draw: () => void drawEffectAt(brush, "fortress/embers", place, { time }) },
			];
		}
		let share = since / lands;
		let flying = {
			x: at.x + (place.x - at.x) * share,
			y: at.y - 6 + (place.y - at.y + 6) * share - Math.sin(share * Math.PI) * EMBERS.high,
		};
		let draw = () => void drawEffectAt(brush, "fortress/ember", flying, { time: since });
		return [{ y: place.y, draw }];
	});
}

/** The detail in a room. */
export const FORTRESS_STAGE: StyleStage<Braziers> = {
	sounds: ["fortress-topple", "fortress-embers"],
	/** Each brazier, standing or on its side, and the embers of the ones that have just fallen. */
	standing(brush, { clock, laid, spent }) {
		return laid.things.flatMap((at, index) => {
			let way = fallOf(spent, index);
			let name = way === null ? "fortress/brazier" : `fortress/brazier-${way}`;
			let time = clock + index * 0.3;
			let bowl = { y: at.y, draw: () => void drawEffectAt(brush, name, at, { time }) };
			let since = fallenIn(laid).get(index);
			if (way === null || since === undefined) return [bowl];
			return [bowl, ...drawEmbers(brush, { at, since, way })];
		});
	},
	/** The stars around the head of a cyclops with its eye shut. */
	over(brush, { time }, foe) {
		if (foe.species !== "common-cyclops" || mindOf(foe).lost <= 0.3) return;
		if (foe.action.kind === "windup" || foe.action.kind === "act") return;
		let at = { x: foe.x, y: foe.y - COMMON_CYCLOPS.head - 1 };
		drawEffectAt(brush, "fortress/dizzy", at, { time });
	},
	/** The fire of the ones that stand, and that of the embers while they burn. */
	lights({ laid, spent }) {
		return laid.things.flatMap((at, index): SpellLight[] => {
			let way = fallOf(spent, index);
			if (way === null) return [{ glow: "fire", x: at.x, y: at.y - 12, size: SHINE.whole }];
			let since = fallenIn(laid).get(index) ?? Infinity;
			return embersOf(at, way).flatMap(({ x, y }, patch) =>
				since < landsAt(patch) + EMBERS.lasts ? [{ glow: "fire", x, y, size: SHINE.embers }] : [],
			);
		});
	},
	/** The iron as it falls, and the coals as they catch fire. */
	hear({ hero }, { from, laid, to }) {
		let seconds = (to - from) * 0.99;
		return Array.from(fallenIn(laid)).flatMap(([index, since]): Sound[] => {
			let volume = nearness(hero, laid.things[index]!);
			if (since < seconds) return [["fortress-topple", 0.7 * volume]];
			let past = since - BRAZIERS.warning;
			return past >= 0 && past < seconds ? [["fortress-embers", 0.7 * volume]] : [];
		});
	},
};
