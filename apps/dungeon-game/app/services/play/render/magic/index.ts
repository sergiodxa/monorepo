/**
 * How a room draws the spells of every branch of magic.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Branches, FallKind, ZoneKind } from "~/app/services/game/magic/branches/index";
import type { SpellEvent } from "~/app/services/game/magic/field";
import type { SpellElement, SpellId } from "~/app/services/game/magic/spells";
import type { Vector } from "~/app/services/game/types";

import type { Brush, Scene, Standing } from "../scene";

import type { BranchDrawing, Burst, FallDrawing, SpellLight, ZoneDrawing } from "./drawing";

import { BODY_DRAWING } from "./body";
import { DARKNESS_DRAWING } from "./darkness";
import { EARTH_DRAWING } from "./earth";
import { ENERGY_DRAWING } from "./energy";
import { FIRE_DRAWING } from "./fire";
import { FORGE_DRAWING } from "./forge";
import { ICE_DRAWING } from "./ice";
import { ILLUSION_DRAWING } from "./illusion";
import { LIGHT_DRAWING } from "./light";
import { LIGHTNING_DRAWING } from "./lightning";
import { METAL_DRAWING } from "./metal";
import { NATURE_DRAWING } from "./nature";
import { NECROMANCY_DRAWING } from "./necromancy";
import { PORTAL_DRAWING } from "./portals";
import { PROTECTION_DRAWING } from "./protection";
import { RUNE_DRAWING } from "./runes";
import { SOUND_DRAWING } from "./sound";
import { THREAD_DRAWING } from "./threads";
import { WAR_DRAWING } from "./war";
import { WATER_DRAWING } from "./water";
import { WIND_DRAWING } from "./wind";

/** The branches by name. */
const DRAWINGS: { readonly [Id in keyof Branches]: BranchDrawing<Id> } = {
	fire: FIRE_DRAWING,
	ice: ICE_DRAWING,
	lightning: LIGHTNING_DRAWING,
	wind: WIND_DRAWING,
	earth: EARTH_DRAWING,
	light: LIGHT_DRAWING,
	darkness: DARKNESS_DRAWING,
	necromancy: NECROMANCY_DRAWING,
	nature: NATURE_DRAWING,
	runes: RUNE_DRAWING,
	illusion: ILLUSION_DRAWING,
	forge: FORGE_DRAWING,
	water: WATER_DRAWING,
	threads: THREAD_DRAWING,
	portals: PORTAL_DRAWING,
	war: WAR_DRAWING,
	protection: PROTECTION_DRAWING,
	body: BODY_DRAWING,
	sound: SOUND_DRAWING,
	energy: ENERGY_DRAWING,
	metal: METAL_DRAWING,
};

/** The same drawings, for whoever asks for the parts every branch may have. */
const ALL: ReadonlyArray<
	Pick<BranchDrawing<keyof Branches>, "carried" | "over" | "shines" | "standing" | "tint">
> = Object.values(DRAWINGS);

/** Joins one part of every branch. */
function joined<Part>(part: "explosions" | "falls" | "shines" | "standing" | "zones"): Part {
	return Object.assign(
		{},
		...Object.values(DRAWINGS).map(
			(drawing: Partial<Record<typeof part, object>>) => drawing[part],
		),
	) as Part;
}

/** How each kind of place is drawn. */
export const ZONES = joined<Readonly<Record<ZoneKind, ZoneDrawing>>>("zones");

/** How each kind of thing about to land is drawn. */
export const FALLS = joined<Readonly<Record<FallKind, FallDrawing>>>("falls");

/** What the explosions of a spell show, for the ones that show more than their impact. */
export const EXPLOSIONS =
	joined<
		Readonly<Partial<Record<SpellId, (event: SpellEvent, foes: ReadonlyArray<Vector>) => Burst[]>>>
	>("explosions");

/** The bursts that take their turn among what stands, so nobody is lost behind them. */
export const STANDING =
	joined<Readonly<Record<string, "floor" | "standing" | undefined>>>("standing");

/** The bursts that shine as another branch, or not at all. */
export const SHINES = joined<Readonly<Record<string, SpellElement | null | undefined>>>("shines");

/** What magic leaves on the character, each part at its turn. */
export function carriedBy(brush: Brush, scene: Scene): Standing[] {
	return ALL.flatMap(({ carried }) => carried?.draw(brush, scene) ?? []);
}

/** The light of what magic leaves on the character. */
export function carriedLights(scene: Scene): SpellLight[] {
	return ALL.flatMap(({ carried }) => carried?.lights(scene) ?? []);
}

/** Draws what magic puts over the whole room: first what darkens it, then what hangs above. */
export function drawOver(brush: Brush, scene: Scene): void {
	for (let { tint } of ALL) tint?.(brush, scene);
	for (let { over } of ALL) over?.(brush, scene);
}
