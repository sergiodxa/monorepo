/**
 * The life of a boss over the game: its name, a bar with the mark where the boss roars, and its title as it wakes. It
 * goes at the foot of the window, over the near wall, since the face of a tall boss reaches the top of it.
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

/**
 * The most the bar takes across, the room its name takes beside it, which fits the longest one of a king, what is
 * between the two, and the least the bar can take there. A window with less room has the name over the bar.
 */
const SIZE = { bar: 120, name: 72, gap: 5, least: 70 } as const;

/** What stays free at each side of it, and under it, in units. */
const APART = { side: 4, under: 3 } as const;

/** Where the baseline of the name and the bar are from the top, and how tall both are, with the name beside or over it. */
const ROWS = {
	beside: { name: 8, bar: 3, height: 10 },
	over: { name: 8, bar: 11, height: 17 },
} as const;

/** The title under the name: how tall its line is, its baseline in it, the gap after a name in its line, and its color. */
const TITLE = { height: 11, baseline: 8, gap: 8, paint: "#ffd35a" } as const;

/** The color of a name. */
const NAME_PAINT = "#ffffff";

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
export function hasBarNow(game: Fight): boolean {
	return bossShown(game) !== null || (game.place === "floor" && hordeShare(game.room) !== null);
}

/** Whether the name goes beside the bar, which needs a wide window. */
function isLong({ foot }: HudLayout): boolean {
	return foot.right - foot.left - APART.side * 2 >= SIZE.name + SIZE.gap + SIZE.least;
}

/** Where the bar goes with its name, or null while neither a boss nor a horde fights. */
export function bossBarArea(game: Fight, layout: HudLayout): Area | null {
	if (!hasBarNow(game)) return null;
	let { foot } = layout;
	let isBeside = isLong(layout);
	let most = isBeside ? SIZE.name + SIZE.gap + SIZE.bar : SIZE.bar;
	let width = Math.min(most, foot.right - foot.left - APART.side * 2);
	let left = Math.floor((foot.left + foot.right - width) / 2);
	let more = game.room.tiamat === undefined ? 0 : QUEEN.down * 2;
	let bottom = foot.bottom - APART.under;
	let { height } = isBeside ? ROWS.beside : ROWS.over;
	return { left, top: bottom - height - more, right: left + width, bottom };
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

/** Something written as a boss wakes, and what it is written with. */
interface Heard {
	text: string;
	paint: string;
	/** Where its middle is across, and its baseline. */
	middle: number;
	y: number;
}

/** What is written for a moment as a boss wakes, and the room it takes. */
export interface TitlePlace extends Area {
	lines: Heard[];
}

/** How much the thumb of the left hand gives up for a title, since nothing is drawn under it, in units. */
const LEFT = 4;

/**
 * Where the title of a boss goes for a moment as it wakes, in the place its bar takes after that. With room for one
 * line it goes after the name, or alone where both do not fit; an upright phone has room for one under the other.
 */
export function bossTitleArea(game: Fight, { layout, names, time }: Naming): TitlePlace | null {
	let boss = bossShown(game);
	if (boss === null || !hasBar(boss.species) || !isMeeting(boss, time)) return null;
	let { tiamat } = game.room;
	let left = tiamat === undefined ? (barOf(boss) ?? 1) : barsOf(tiamat).bars[0]!;
	if (left < 1) return null;
	let { foot } = layout;
	let { name, title } = names[boss.species];
	let bottom = foot.bottom - APART.under;
	let whole = foot.right - LEFT * 2;
	let row = { bottom, middle: Math.floor((foot.left + foot.right) / 2), whole };
	if (!isLong(layout)) {
		let titled = linesOf(title, whole).map((text) => ({ text, paint: TITLE.paint }));
		let isLow = foot.left > 0;
		return stacked([...(isLow ? [] : [{ text: name, paint: NAME_PAINT }]), ...titled], row);
	}
	let [first, second] = [widthOf(name), widthOf(title)];
	let both = first + TITLE.gap + second;
	if (both > whole) return stacked([{ text: title, paint: TITLE.paint }], row);
	let start = Math.max(LEFT, Math.min(row.middle - Math.floor(both / 2), foot.right - LEFT - both));
	let y = bottom - TITLE.height + TITLE.baseline;
	return {
		left: start,
		top: bottom - TITLE.height,
		right: start + both,
		bottom,
		lines: [
			{ text: name, paint: NAME_PAINT, middle: start + Math.floor(first / 2), y },
			{
				text: title,
				paint: TITLE.paint,
				middle: start + first + TITLE.gap + Math.floor(second / 2),
				y,
			},
		],
	};
}

/** Puts some lines one under another, as near the middle as the screen lets them. */
function stacked(
	lines: ReadonlyArray<Pick<Heard, "paint" | "text">>,
	{ bottom, middle, whole }: { bottom: number; middle: number; whole: number },
): TitlePlace {
	let width = widestOf(lines.map(({ text }) => text)) + 2;
	let left = Math.max(LEFT, Math.min(middle - Math.floor(width / 2), LEFT + whole - width));
	let top = bottom - TITLE.height * lines.length;
	let center = left + Math.floor(width / 2);
	let written = lines.map((line, at) => ({
		...line,
		middle: center,
		y: top + TITLE.height * at + TITLE.baseline,
	}));
	return { left, top, right: left + width, bottom, lines: written };
}

/** The most the three bars of Tiamat take at the foot of the window, which her lair leaves free under the character. */
export function queenRoom(layout: HudLayout): number {
	return (isLong(layout) ? ROWS.beside : ROWS.over).height + QUEEN.down * 2 + APART.under;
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

/** Where the name and the bar go in their area. */
interface Row {
	/** The middle of the name and its baseline. */
	middle: number;
	baseline: number;
	/** Where the bar starts, and how wide it is. */
	x: number;
	y: number;
	width: number;
}

/** Puts a name and its bar in the middle of their area, with the name in the middle of the bars beside it. */
function rowOf(name: string, area: Area, isBeside: boolean): Row {
	let rows = isBeside ? ROWS.beside : ROWS.over;
	let room = area.right - area.left;
	let y = area.top + rows.bar;
	let long = widthOf(name);
	if (!isBeside) {
		let middle = area.left + Math.floor(room / 2);
		return { middle, baseline: area.top + rows.name, x: area.left, y, width: room };
	}
	let width = Math.min(SIZE.bar, room - long - SIZE.gap);
	let left = area.left + Math.floor((room - long - SIZE.gap - width) / 2);
	let more = area.bottom - area.top - rows.height;
	return {
		middle: left + Math.floor(long / 2),
		baseline: area.top + rows.name + Math.floor(more / 2),
		x: left + long + SIZE.gap,
		y,
		width,
	};
}

/** Draws the three bars of Tiamat one under another, the last one in five parts with the color of each head. */
function drawQueenBars(
	context: CanvasRenderingContext2D,
	tiamat: Tiamat,
	{ isRoaring, row: { width, x: left, y: top } }: { row: Row; isRoaring: boolean },
): void {
	let { bars, parts } = barsOf(tiamat);
	for (let bar of [0, 1]) {
		let paints = isRoaring && bar === tiamat.phase ? PAINT.roar : PAINT.life;
		drawBar(context, { x: left, y: top + bar * QUEEN.down, width }, bars[bar]!, paints);
	}
	let part = snap((width - QUEEN.apart * (parts.length - 1)) / parts.length);
	for (let [index, share] of parts.entries()) {
		let [light, body] = TONES[index]!;
		let paints = isRoaring && tiamat.phase === 2 ? PAINT.roar : ([light, body] as const);
		let x = left + index * (part + QUEEN.apart);
		drawBar(context, { x, y: top + QUEEN.down * 2, width: part }, share, paints);
	}
}

/** Draws the life of a boss in one bar, with the mark at half of it. */
function drawLife(
	context: CanvasRenderingContext2D,
	{ isRoaring, row, share }: { row: Row; share: number; isRoaring: boolean },
): void {
	let { width, y } = row;
	drawBar(context, row, share, isRoaring ? PAINT.roar : PAINT.life);
	let mark = row.x + snap(width * BOSS_BAR.turns);
	context.fillStyle = MARK.edge;
	context.fillRect(mark - 1, y - 1, 2, 7);
	context.fillStyle = share > BOSS_BAR.turns ? MARK.ahead : MARK.past;
	context.fillRect(mark - 0.5, y - 0.5, 1, 6);
}

/** Draws the life of the boss that is fighting, what is left of a horde, or nothing, and says the room it took. */
export function drawBossBar(
	context: CanvasRenderingContext2D,
	game: Fight,
	naming: Naming & { horde: string },
): Area | null {
	let { horde, layout, names, time } = naming;
	let boss = bossShown(game);
	let area = bossBarArea(game, layout);
	if (area === null) return null;
	let name = boss !== null && hasBar(boss.species) ? names[boss.species].name : horde;
	let title = bossTitleArea(game, naming);
	if (title !== null) {
		for (let { text, ...line } of title.lines) drawName(context, text, line);
		return title;
	}
	let row = rowOf(name, area, isLong(layout));
	let isRoaring = boss?.mind?.turning === true && time % 0.24 < 0.12;
	let { tiamat } = game.room;
	if (boss === null) drawBar(context, row, hordeShare(game.room) ?? 0, PAINT.life);
	else if (tiamat !== undefined) drawQueenBars(context, tiamat, { isRoaring, row });
	else drawLife(context, { isRoaring, row, share: barOf(boss) ?? 0 });
	drawName(context, name, { middle: row.middle, paint: NAME_PAINT, y: row.baseline });
	return area;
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
