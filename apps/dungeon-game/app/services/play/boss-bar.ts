/**
 * The life of a boss over the game: its name, a bar and the mark at half of it, where the boss roars and
 * fights another way. It goes at the top between the parts of the status, or under them on a narrow screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Game } from "~/app/services/game/engine";
import type { GuardSpecies } from "~/app/services/game/foes/bosses";
import type { Foe } from "~/app/services/game/types";

import { BOSS_BAR } from "~/app/services/game/balance";
import { barOf, isAwake } from "~/app/services/game/foes";
import { hasBar } from "~/app/services/game/foes/bosses";
import { snap } from "~/resources/art/sprite";

import type { Area, HudLayout } from "./hud-layout";

import { drawBar } from "./hud";
import { mapArea } from "./hud-layout";
import { widthOf, write } from "./lettering";

/** What the bar takes from the game. */
type Fight = Pick<Game, "place" | "room" | "rooms">;

/** The widest and the narrowest the bar is at the top, and how tall it is with its name, in units. */
const SIZE = { most: 120, least: 70, height: 17 } as const;

/** What stays free beside it: around the panel of the character, the map, and the numbers beside each. */
const APART = { panel: 8, crystals: 40, numbers: 32, map: 8, edge: 4 } as const;

/**
 * How far under the mana it goes when there is no room at the top: clear of the slots of the spells, which
 * a phone has on its buttons.
 */
const UNDER = { phone: 7, computer: 13 } as const;

/** Where the bar is from the top of its area, and the letters of the name, by their baseline. */
const ROWS = { name: 8, bar: 11 } as const;

/** The colors of the life left, light and dark, and the ones it blinks in while the boss roars. */
const PAINT = { life: ["#ff8a6c", "#b8283c"], roar: ["#fff6cc", "#ffd35a"] } as const;

/** The mark at half: its edge, itself, and how it stays once the boss has gone past it. */
const MARK = { edge: "#1a1624", ahead: "#ffe48a", past: "#6c6488" } as const;

/** The boss whose life shows, from the moment it wakes, or null. */
export function bossShown({ place, room }: Pick<Game, "place" | "room">): Foe | null {
	if (place !== "floor") return null;
	return room.foes.find((foe) => hasBar(foe.species) && isAwake(foe)) ?? null;
}

/** Where the bar goes with its name, or null while no boss fights. */
export function bossBarArea(game: Fight, layout: HudLayout): Area | null {
	if (bossShown(game) === null) return null;
	let map = mapArea(game, layout);
	let edge = layout.isBeside && map !== null ? map.left : layout.width;
	let from = layout.panel + APART.panel;
	let to = edge - APART.crystals;
	let top = 1;
	if (layout.isStacked || to - from < SIZE.least) {
		from = APART.edge;
		to = (map?.left ?? layout.width) - (layout.isBeside ? APART.numbers : APART.map);
		top = layout.mana + (layout.map.most === null ? UNDER.computer : UNDER.phone);
	}
	let width = Math.min(SIZE.most, to - from);
	let left = Math.min(to - width, Math.max(from, Math.floor((layout.width - width) / 2)));
	return { left, top, right: left + width, bottom: top + SIZE.height };
}

/** Writes the name with a dark edge, so it reads over any floor. */
function drawName(
	context: CanvasRenderingContext2D,
	name: string,
	middle: number,
	y: number,
): void {
	let left = middle - Math.floor(widthOf(name) / 2);
	context.fillStyle = MARK.edge;
	for (let across of [-1, 0, 1]) {
		for (let down of [-1, 0, 1]) write(context, name, left + across, y + down);
	}
	context.fillStyle = "#ffffff";
	write(context, name, left, y);
}

/** Draws the life of the boss that is fighting, or nothing. */
export function drawBossBar(
	context: CanvasRenderingContext2D,
	game: Fight,
	{ layout, names, time }: { layout: HudLayout; names: BossNames; time: number },
): void {
	let boss = bossShown(game);
	let area = bossBarArea(game, layout);
	if (boss === null || area === null || !hasBar(boss.species)) return;
	let share = barOf(boss) ?? 0;
	let width = area.right - area.left;
	let y = area.top + ROWS.bar;
	let isRoaring = boss.mind?.turning === true && time % 0.24 < 0.12;
	drawBar(context, { x: area.left, y, width }, share, isRoaring ? PAINT.roar : PAINT.life);
	let mark = area.left + snap(width * BOSS_BAR.turns);
	context.fillStyle = MARK.edge;
	context.fillRect(mark - 1, y - 1, 2, 7);
	context.fillStyle = share > BOSS_BAR.turns ? MARK.ahead : MARK.past;
	context.fillRect(mark - 0.5, y - 0.5, 1, 6);
	drawName(context, names[boss.species], area.left + Math.floor(width / 2), area.top + ROWS.name);
}

/** The name of each boss with a bar. */
export type BossNames = Readonly<Record<GuardSpecies, string>>;

/** The names of one translator, kept while the language is the same. */
const WRITTEN = new WeakMap<I18n["t"], BossNames>();

/** What each boss is called, beginning with a capital as a title does. */
export function bossNames(t: I18n["t"]): BossNames {
	let names = WRITTEN.get(t);
	if (names === undefined) {
		let species = Object.keys(BOSS_BAR.life) as GuardSpecies[];
		let written = species.map((one) => {
			let name = t(`economy.species.${one}.one`);
			return [one, name.charAt(0).toUpperCase() + name.slice(1)] as const;
		});
		names = Object.fromEntries(written) as BossNames;
		WRITTEN.set(t, names);
	}
	return names;
}
