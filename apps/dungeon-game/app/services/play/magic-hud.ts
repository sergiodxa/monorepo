/**
 * The magic of the character under their stamina: the bar of mana and a slot for each spell, dark while
 * it rests and gray while there is no mana for it. Both are there once any spell is known.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyKind } from "~/app/services/game/allies/kinds/index";
import type { Ally } from "~/app/services/game/allies/state";
import type { Game } from "~/app/services/game/engine";
import type { SpellEvent } from "~/app/services/game/magic/field";
import type { Magic, SlotStatus } from "~/app/services/game/magic/magic";
import type { SpellId } from "~/app/services/game/magic/spells";
import type { Art } from "~/resources/art/bitmap";

import { ALLY_LOOKS } from "~/resources/art/allies/index";
import { SEND_BADGE } from "~/resources/art/allies/send-badge";
import { flatOf, writtenOf } from "~/resources/art/bitmap";
import { SPELL_ICONS } from "~/resources/art/spells/looks/index";
import { enlarge, snap } from "~/resources/art/sprite";

import { drawBar, paint, paintArt } from "./hud";
import { BAR } from "./hud-layout";
import { hasSpells } from "./magic-view";

/** Seconds a refused spell shows it: the mana in red, or the slot shaking. */
const REFUSAL = 0.4;

/** Seconds the bar of a chant stays after it is cut, which outlasts the white of the hit that cut it. */
const CUT = 0.7;

/** Where the slots go after the bar, how much higher, their size and the step to the next one. */
const SLOT = { gap: 4, above: 1, size: 12, step: 14 } as const;

/** The colors of the mana, light and dark, and the ones it takes when it is not enough. */
const MANA_PAINT = { full: ["#90c8ff", "#4070d8"], short: ["#ff9080", "#c84838"] } as const;

/** The refusals on the screen, and the chants cut before their end. */
export class MagicSigns {
	/** Time left with the mana in red. */
	short = 0;
	/** The spell that was pressed too soon or with nobody to raise, and the time left of its slot shaking. */
	early: { spell: SpellId; time: number } | null = null;
	/** How far the last chant got before it was cut, and the time its bar stays. */
	cut: { share: number; time: number } | null = null;

	/** Starts showing each spell refused in the last steps. */
	react(events: ReadonlyArray<SpellEvent>): void {
		for (let { kind, share = 0, spell } of events) {
			if (kind === "chanting") this.cut = null;
			if (kind === "cancelled") this.cut = { share, time: CUT };
			if (kind === "no-mana") this.short = REFUSAL;
			if (kind === "cooling" || kind === "no-fallen") this.early = { spell, time: REFUSAL };
		}
	}

	/** Counts down what is shown. */
	step(seconds: number): void {
		this.short = Math.max(0, this.short - seconds);
		if (this.cut !== null && (this.cut.time -= seconds) <= 0) this.cut = null;
		if (this.early !== null && (this.early.time -= seconds) <= 0) this.early = null;
	}
}

/** The colors of an icon with only their light, for a spell there is no mana for. */
function grayed(art: Art): Art {
	let bitmap = flatOf(art);
	let grays = Object.entries<string>(bitmap.colors).map(([key, color]) => {
		let [red, green, blue] = [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));
		let light = Math.round((red! * 0.3 + green! * 0.59 + blue! * 0.11) * 0.55)
			.toString(16)
			.padStart(2, "0");
		return [key, `#${light.repeat(3)}${color.slice(7)}`];
	});
	return { bitmap: bitmap.recolor(Object.fromEntries(grays) as Record<string, string>) };
}

/** The icon of each spell in gray, worked out once. */
const GRAYS = Object.fromEntries(
	Object.entries(SPELL_ICONS).map(([spell, icon]) => [spell, grayed(icon)]),
) as Readonly<Record<SpellId, Art>>;

/** How far to one side a slot is while it shakes. */
function shakeOf({ early }: MagicSigns, spell: SpellId): number {
	return early?.spell === spell ? Math.round(Math.sin(early.time * 60)) : 0;
}

/** The edge of a slot being recited, of one that Hecate would make stronger, and of any other. */
const EDGES = { chanting: "#ffe48a", woven: "#d88cf0", plain: "#1a1624" } as const;

/** Draws the slot of a spell whose button sends an ally: whole, edged in its color and with an arrow over it. */
function drawSender(
	context: CanvasRenderingContext2D,
	{ ally, spell, x, y }: { ally: AllyKind; spell: SpellId; x: number; y: number },
): void {
	let { size } = SLOT;
	context.fillStyle = ALLY_LOOKS[ally].light;
	context.fillRect(x, y, size, size);
	context.fillStyle = "#2a2540";
	context.fillRect(x + 1, y + 1, size - 2, size - 2);
	paintArt(context, SPELL_ICONS[spell], x + 2, y + 2);
	paintArt(context, { bitmap: SEND_BADGE }, x + size - 5, y + size - 4.5);
}

/** Draws a slot. Its wait is a shade that goes away from the top, and a chant or a held spell lights its edge. */
function drawSlot(
	context: CanvasRenderingContext2D,
	{ affordable, cooling, isWoven, known }: SlotStatus,
	{ isChanting, x, y }: { isChanting: boolean; x: number; y: number },
): void {
	let { size } = SLOT;
	let edge = isWoven && affordable && cooling === 0 ? EDGES.woven : EDGES.plain;
	context.fillStyle = isChanting ? EDGES.chanting : edge;
	context.fillRect(x, y, size, size);
	context.fillStyle = "#2a2540";
	context.fillRect(x + 1, y + 1, size - 2, size - 2);
	paintArt(context, (affordable ? SPELL_ICONS : GRAYS)[known.spell], x + 2, y + 2);
	if (cooling === 0) return;
	let shade = snap((size - 2) * cooling);
	context.fillStyle = "#0a0818b8";
	context.fillRect(x + 1, y + size - 1 - shade, size - 2, shade);
}

/** What the line of magic shows besides the magic itself. */
export interface MagicBar {
	/** The mana of a full bar. */
	full: number;
	hasSlots: boolean;
	/** The ally the button of each slot sends now, or null while it casts. */
	sends: ReadonlyArray<AllyKind | null>;
	signs: MagicSigns;
	y: number;
}

/**
 * Draws the mana and the slots, without the slots where the buttons on the screen already show the
 * spells. A free slot leaves its place empty.
 */
export function drawMagic(
	context: CanvasRenderingContext2D,
	magic: Magic,
	{ full, hasSlots, sends, signs, y }: MagicBar,
): void {
	if (!hasSpells(magic.progress)) return;
	drawBar(
		context,
		{ ...BAR, y },
		magic.mana / full,
		signs.short > 0 ? MANA_PAINT.short : MANA_PAINT.full,
	);
	if (!hasSlots) return;
	for (let slot of magic.progress.slots.keys()) {
		let status = magic.status(slot);
		let left = BAR.x + BAR.width + SLOT.gap + slot * SLOT.step;
		if (status === null) continue;
		let ally = sends[slot] ?? null;
		if (ally !== null) {
			drawSender(context, { ally, spell: status.known.spell, x: left, y: y - SLOT.above });
			continue;
		}
		drawSlot(context, status, {
			isChanting: magic.chant?.slot === slot || magic.going === slot,
			x: left + shakeOf(signs, status.known.spell),
			y: y - SLOT.above,
		});
	}
}

/** The mark of an ally: its size with its bar, how far apart they are, and the colors of its life. */
const FACE = {
	size: 8,
	step: 11,
	bar: 2,
	full: "#58e8c0",
	low: "#f0b050",
	edge: "#1a1624",
} as const;

/**
 * Draws whoever a spell called to fight beside the character, each with what is left of its life under its face, in the line
 * of the mana after the slots a screen shows there.
 */
export function drawCompany(
	context: CanvasRenderingContext2D,
	{ allies: all }: Pick<Game, "allies">,
	{ slots, y }: { slots: number; y: number },
): void {
	let { bar, edge, full, low, size, step } = FACE;
	let allies = all.filter((ally): ally is Ally => ally.mate === null);
	let first = BAR.x + BAR.width + SLOT.gap + slots * SLOT.step;
	for (let [index, { kind, life }] of allies.entries()) {
		let x = first + index * step;
		context.fillStyle = edge;
		context.fillRect(x, y + size - 1, size, bar + 1);
		context.fillStyle = life < 0.35 ? low : full;
		context.fillRect(x + 0.5, y + size - 0.5, Math.max(0.5, snap((size - 1) * life)), bar);
		let { grid, palette } = writtenOf(ALLY_LOOKS[kind].face);
		paint(context, enlarge(grid), palette, x, y);
	}
}
