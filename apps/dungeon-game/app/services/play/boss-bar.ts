/**
 * The life of a boss over the game: its name, a bar, its title as it wakes and the mark at half of it, where the boss roars and
 * fights another way. It goes at the top between the parts of the status, or under them on a narrow screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Game } from "~/app/services/game/engine";
import type { BarSpecies, GuardSpecies } from "~/app/services/game/foes/bosses";
import type { Tiamat } from "~/app/services/game/tiamat/tiamat";
import type { Foe } from "~/app/services/game/types";

import { BOSS_BAR } from "~/app/services/game/balance";
import { barOf, isAwake } from "~/app/services/game/foes";
import { hasBar } from "~/app/services/game/foes/bosses";
import { hordeShare } from "~/app/services/game/hordes/horde";
import { KINGS } from "~/app/services/game/kings/kinds";
import { LORDS } from "~/app/services/game/lords/kinds";
import { rivalOf } from "~/app/services/game/rivals/rivals";
import { isHead, TIAMAT_HEADS } from "~/app/services/game/tiamat/kinds";
import { barsOf } from "~/app/services/game/tiamat/tiamat";
import { snap } from "~/resources/art/sprite";
import { TONES } from "~/resources/art/tiamat/colors";

import type { Area, HudLayout } from "./hud-layout";

import { drawBar } from "./hud";
import { mapArea, panelsOf } from "./hud-layout";
import { widthOf, write } from "./lettering";
import { isMeeting } from "./render/titles";

/** What the bar takes from the game. */
type Fight = Pick<Game, "place" | "room" | "rooms">;

/** What the names of the bosses are written with. */
interface Naming {
	layout: HudLayout;
	names: BossNames;
	time: number;
}

/** The widest and the narrowest the bar is at the top, and how tall it is with its name, in units. */
const SIZE = { most: 120, least: 70, height: 17 } as const;

/**
 * The least it is beside the map, in units, so the longest name of a king fits over it. With less room than this
 * it goes under the map, as wide as the screen lets it.
 */
const NAMED = 72;

/** What stays free beside it: around the panel of the character, the map, and the numbers beside each. */
const APART = { panel: 8, crystals: 40, numbers: 32, map: 8, edge: 4 } as const;

/**
 * How far under the mana it goes when there is no room at the top: clear of the slots of the spells, which
 * a phone has on its buttons.
 */
const UNDER = { phone: 7, computer: 13 } as const;

/** Where the bar is from the top of its area, and the letters of the name, by their baseline. */
const ROWS = { name: 8, bar: 11 } as const;

/** The title under the bar: how tall its line is, its baseline in it, what it leaves at each side, and its color. */
const TITLE = { height: 11, baseline: 8, apart: 2, paint: "#ffd35a" } as const;

/** The colors of the life left, light and dark, and the ones it blinks in while the boss roars. */
const PAINT = { life: ["#ff8a6c", "#b8283c"], roar: ["#fff6cc", "#ffd35a"] } as const;

/** What is between one of the three bars of Tiamat and the next, and between the parts of her last one, in units. */
const QUEEN = { down: 6, apart: 1 } as const;

/** The mark at half: its edge, itself, and how it stays once the boss has gone past it. */
const MARK = { edge: "#1a1624", ahead: "#ffe48a", past: "#6c6488" } as const;

/** The boss whose life shows, from the moment it wakes, or null. */
export function bossShown({ place, room }: Pick<Game, "place" | "room">): Foe | null {
	if (place !== "floor") return null;
	return room.foes.find((foe) => hasBar(foe.species) && isAwake(foe)) ?? null;
}

/** Whether a bar shows now: that of a boss awake, or that of a horde that has begun. */
function hasBarNow(game: Fight): boolean {
	return bossShown(game) !== null || (game.place === "floor" && hordeShare(game.room) !== null);
}

/** Where the bar goes with its name, or null while neither a boss nor a horde fights. */
export function bossBarArea(game: Fight, layout: HudLayout): Area | null {
	if (!hasBarNow(game)) return null;
	let map = mapArea(game, layout);
	let edge = layout.isBeside && map !== null ? map.left : layout.width;
	let from = layout.panel + APART.panel;
	let to = edge - APART.crystals;
	let top = 1;
	if (layout.isStacked || to - from < SIZE.least) {
		from = APART.edge;
		to = (map?.left ?? layout.width) - (layout.isBeside ? APART.numbers : APART.map);
		top = layout.mana + (layout.map.most === null ? UNDER.computer : UNDER.phone);
		if (map !== null && to - from < NAMED) {
			to = layout.width - APART.edge;
			top = Math.max(top, map.bottom + 2);
		}
	}
	let width = Math.min(SIZE.most, to - from);
	let left = Math.min(to - width, Math.max(from, Math.floor((layout.width - width) / 2)));
	let more = game.room.tiamat === undefined ? 0 : QUEEN.down * 2;
	return { left, top, right: left + width, bottom: top + SIZE.height + more };
}

/** Whether two areas share any of the screen. */
function areOver(one: Area, other: Area): boolean {
	let isAcross = one.left < other.right && one.right > other.left;
	return isAcross && one.top < other.bottom && one.bottom > other.top;
}

/** A title in one line, or in the two most even ones when it is wider than the room it has. */
function linesOf(title: string, room: number): string[] {
	let best = [title];
	if (widthOf(title) + 2 <= room) return best;
	let words = title.split(" ");
	for (let at = 1; at < words.length; at++) {
		let lines = [words.slice(0, at).join(" "), words.slice(at).join(" ")];
		if (widestOf(lines) < widestOf(best)) best = lines;
	}
	return best;
}

/** How wide the widest of some lines is. */
function widestOf(lines: ReadonlyArray<string>): number {
	return Math.max(...lines.map((line) => widthOf(line)));
}

/** The place of a title and the lines it is written in. */
export interface TitlePlace extends Area {
	lines: string[];
}

/**
 * Where the title of the boss goes, under its bar for a moment as it wakes, beside the map or else under it.
 * It is null after that, and where the title has no room between the parts of the status.
 */
export function bossTitleArea(
	game: Fight,
	{ layout, names, taken, time }: Naming & { taken: Area | null },
): TitlePlace | null {
	let boss = bossShown(game);
	let bar = bossBarArea(game, layout);
	if (boss === null || bar === null || !hasBar(boss.species) || !isMeeting(boss, time)) return null;
	let map = mapArea(game, layout);
	let whole = layout.width - TITLE.apart;
	let lines = linesOf(names[boss.species].title, whole - TITLE.apart);
	let width = widestOf(lines) + 2;
	let beside = map === null ? whole : map.left - TITLE.apart;
	let isUnder = map !== null && width + TITLE.apart > beside;
	let end = isUnder ? whole : beside;
	let top = isUnder ? Math.max(bar.bottom, map!.bottom + TITLE.apart) : bar.bottom;
	let middle = Math.floor((bar.left + bar.right - width) / 2);
	let left = Math.max(TITLE.apart, Math.min(middle, end - width));
	let area = { left, top, right: left + width, bottom: top + TITLE.height * lines.length };
	let others = [...panelsOf(game, layout), ...(taken === null ? [] : [taken])];
	return area.right > end || others.some((other) => areOver(area, other))
		? null
		: { ...area, lines };
}

/** Writes a name or a title with a dark edge, so it reads over any floor. */
function drawName(
	context: CanvasRenderingContext2D,
	name: string,
	{ middle, paint, y }: { middle: number; paint: string; y: number },
): void {
	let left = middle - Math.floor(widthOf(name) / 2);
	context.fillStyle = MARK.edge;
	for (let across of [-1, 0, 1]) {
		for (let down of [-1, 0, 1]) write(context, name, left + across, y + down);
	}
	context.fillStyle = paint;
	write(context, name, left, y);
}

/** Draws how much is left of a horde: a plain bar with its name, which has no second half to mark. */
function drawHordeBar(
	context: CanvasRenderingContext2D,
	game: Fight,
	{ area, name }: { area: Area; name: string },
): void {
	let share = hordeShare(game.room);
	if (share === null) return;
	let width = area.right - area.left;
	drawBar(context, { x: area.left, y: area.top + ROWS.bar, width }, share, PAINT.life);
	let middle = area.left + Math.floor(width / 2);
	drawName(context, name, { middle, paint: "#ffffff", y: area.top + ROWS.name });
}

/** Draws the three bars of Tiamat one under another, the last one in five parts with the color of each head. */
function drawQueenBars(
	context: CanvasRenderingContext2D,
	tiamat: Tiamat,
	{ area, isRoaring }: { area: Area; isRoaring: boolean },
): void {
	let { bars, parts } = barsOf(tiamat);
	let width = area.right - area.left;
	let top = area.top + ROWS.bar;
	for (let bar of [0, 1]) {
		let paints = isRoaring && bar === tiamat.phase ? PAINT.roar : PAINT.life;
		drawBar(context, { x: area.left, y: top + bar * QUEEN.down, width }, bars[bar]!, paints);
	}
	let part = snap((width - QUEEN.apart * (parts.length - 1)) / parts.length);
	for (let [index, share] of parts.entries()) {
		let [light, body] = TONES[index]!;
		let paints = isRoaring && tiamat.phase === 2 ? PAINT.roar : ([light, body] as const);
		let x = area.left + index * (part + QUEEN.apart);
		drawBar(context, { x, y: top + QUEEN.down * 2, width: part }, share, paints);
	}
}

/** Draws the life of a boss in one bar, with the mark at half of it. */
function drawLife(
	context: CanvasRenderingContext2D,
	{ area, isRoaring, share }: { area: Area; share: number; isRoaring: boolean },
): void {
	let width = area.right - area.left;
	let y = area.top + ROWS.bar;
	drawBar(context, { x: area.left, y, width }, share, isRoaring ? PAINT.roar : PAINT.life);
	let mark = area.left + snap(width * BOSS_BAR.turns);
	context.fillStyle = MARK.edge;
	context.fillRect(mark - 1, y - 1, 2, 7);
	context.fillStyle = share > BOSS_BAR.turns ? MARK.ahead : MARK.past;
	context.fillRect(mark - 0.5, y - 0.5, 1, 6);
}

/** Draws the life of the boss that is fighting, what is left of a horde, or nothing. */
export function drawBossBar(
	context: CanvasRenderingContext2D,
	game: Fight,
	naming: Naming & { horde: string; taken: Area | null },
): void {
	let { horde, layout, names, time } = naming;
	let boss = bossShown(game);
	let area = bossBarArea(game, layout);
	if (area === null) return;
	if (boss === null) return drawHordeBar(context, game, { area, name: horde });
	if (!hasBar(boss.species)) return;
	let isRoaring = boss.mind?.turning === true && time % 0.24 < 0.12;
	let { tiamat } = game.room;
	if (tiamat !== undefined) drawQueenBars(context, tiamat, { area, isRoaring });
	else drawLife(context, { area, isRoaring, share: barOf(boss) ?? 0 });
	let middle = area.left + Math.floor((area.right - area.left) / 2);
	let { name } = names[boss.species];
	drawName(context, name, { middle, paint: "#ffffff", y: area.top + ROWS.name });
	let row = bossTitleArea(game, naming);
	if (row === null) return;
	let center = Math.floor((row.left + row.right) / 2);
	for (let [index, line] of row.lines.entries()) {
		let y = row.top + TITLE.height * index + TITLE.baseline;
		drawName(context, line, { middle: center, paint: TITLE.paint, y });
	}
}

/** The name of each boss with a bar, and its title for a line of its own. */
export type BossNames = Readonly<Record<BarSpecies, { name: string; title: string }>>;

/** The names of one translator, kept while the language is the same. */
const WRITTEN = new WeakMap<I18n["t"], BossNames>();

/** A name as a line of its own begins. */
function titled(name: string): string {
	return name.charAt(0).toUpperCase() + name.slice(1);
}

/** What each boss is called. */
export function bossNames(t: I18n["t"]): BossNames {
	let names = WRITTEN.get(t);
	if (names === undefined) {
		let species = [
			...(Object.keys(BOSS_BAR.life) as GuardSpecies[]),
			...KINGS,
			...LORDS,
			...TIAMAT_HEADS,
		];
		let written = species.map((one) => {
			let title = t(`economy.guards.${one}`);
			let name = t(`economy.species.${one}.one`);
			return [one, { name: titled(name), title: titled(title) }] as const;
		});
		names = Object.fromEntries(written) as BossNames;
		WRITTEN.set(t, names);
	}
	return names;
}

/** What Tiamat is called, whichever of her heads the character fights. */
export function queenName(t: I18n["t"]): { name: string; title: string } {
	return { name: t("economy.queen.name"), title: titled(t("economy.queen.title")) };
}

/**
 * What the boss that fights is called. A slime that beat the character goes by the name it took, with what it has
 * become as its title, and every head of Tiamat by hers.
 */
export function namesIn(t: I18n["t"], game: Pick<Game, "place" | "progress" | "room">): BossNames {
	let names = bossNames(t);
	let boss = bossShown(game);
	if (boss !== null && isHead(boss.species)) return { ...names, [boss.species]: queenName(t) };
	let rival = boss === null ? null : rivalOf(game.progress, boss);
	if (rival === null) return names;
	return { ...names, "slime-king": { name: rival.name, title: names["slime-king"].name } };
}
